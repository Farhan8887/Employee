import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  appendLedgerEntry,
  calculateWorkingDays,
  getEmployeeLeavePortalData,
} from "@/lib/leave-management";
import { createEmployeeRequest, updateEmployeeRequestStatus } from "@/lib/requests";
import { getEmployeeProfileByEmail } from "@/lib/users";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 }
    );
  }

  const employee = await getEmployeeProfileByEmail(session.email);
  const data = await getEmployeeLeavePortalData(
    employee || { email: session.email, department: session.department }
  );
  return NextResponse.json(data);
}

export async function POST(request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON." }, { status: 400 });
  }

  const employee = await getEmployeeProfileByEmail(session.email);
  const portalData = await getEmployeeLeavePortalData(
    employee || { email: session.email, department: session.department }
  );

  const action = body?.action;

  if (action === "preview" || action === "apply") {
    const leaveTypeCode = String(body.leaveTypeCode || "").trim().toUpperCase();
    const balanceRow = portalData.balances.find(
      (b) => b.leaveTypeCode === leaveTypeCode
    );
    const rule = balanceRow?.rule || {};

    const calc = calculateWorkingDays({
      fromDate: body.fromDate,
      toDate: body.toDate || body.fromDate,
      startSession: body.startSession || "full",
      endSession: body.endSession || "full",
      calendar: portalData.calendar,
      sandwichRule: Boolean(rule.sandwichRule),
    });

    const errors = [];
    if (calc.days <= 0) {
      errors.push("Selected range has 0 working days.");
    }
    if (balanceRow) {
      const minAllowed = rule.allowNegative
        ? -Number(rule.negativeLimit || 0)
        : 0;
      if (balanceRow.available - calc.days < minAllowed) {
        errors.push(
          `Insufficient ${balanceRow.leaveTypeName} balance (Available: ${balanceRow.available}, Requested: ${calc.days}).`
        );
      }
    }
    if (
      rule.maxConsecutiveDays &&
      calc.days > Number(rule.maxConsecutiveDays)
    ) {
      errors.push(
        `Exceeds maximum consecutive days (${rule.maxConsecutiveDays}).`
      );
    }
    if (
      balanceRow?.attachmentRequired &&
      calc.days >= Number(balanceRow.attachmentThresholdDays || 1) &&
      !String(body.attachmentName || "").trim()
    ) {
      errors.push(
        `Attachment is required for ${balanceRow.leaveTypeName} of ${balanceRow.attachmentThresholdDays}+ day(s).`
      );
    }

    if (action === "preview") {
      return NextResponse.json({
        days: calc.days,
        holidaysHit: calc.holidaysHit,
        weeklyOffsHit: calc.weeklyOffsHit,
        valid: errors.length === 0,
        errors,
      });
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { message: errors[0], errors },
        { status: 400 }
      );
    }

    const reqResult = await createEmployeeRequest({
      category: "leave",
      requestType: balanceRow?.leaveTypeName || leaveTypeCode,
      employeeId: employee?.id || session.id,
      employeeCode: employee?.employeeCode || session.employeeCode || "",
      employeeName:
        employee
          ? `${employee.firstName} ${employee.lastName}`.trim()
          : session.name,
      employeeEmail: session.email,
      department: employee?.department || session.department || "",
      title: `${balanceRow?.leaveTypeName || leaveTypeCode} (${calc.days}d)`,
      dateRange: body.toDate
        ? `${body.fromDate} → ${body.toDate}`
        : body.fromDate,
      reason: String(body.reason || "").trim(),
      metadata: {
        leaveTypeCode,
        days: calc.days,
        startSession: body.startSession || "full",
        endSession: body.endSession || "full",
        contactDetails: body.contactDetails || "",
        attachmentName: body.attachmentName || "",
      },
      status: "Pending",
    });

    if (!reqResult.ok) {
      return NextResponse.json(
        { message: reqResult.message },
        { status: reqResult.status }
      );
    }

    await appendLedgerEntry({
      employeeEmail: session.email,
      leaveTypeCode,
      policyId: portalData.policy?.id || "",
      type: "lock",
      amount: calc.days,
      reason: `Pending leave request (${reqResult.request.dateRange})`,
      referenceId: reqResult.request.id,
      actorEmail: session.email,
    });

    const refreshed = await getEmployeeLeavePortalData(
      employee || { email: session.email, department: session.department }
    );
    return NextResponse.json(
      { message: "Leave request submitted.", request: reqResult.request, ...refreshed },
      { status: 201 }
    );
  }

  if (action === "withdraw") {
    const res = await updateEmployeeRequestStatus(
      body.requestId,
      "Rejected",
      "Withdrawn by employee",
      session.email
    );
    if (!res.ok) {
      return NextResponse.json({ message: res.message }, { status: res.status });
    }
    if (res.request?.metadata?.leaveTypeCode && res.request?.metadata?.days) {
      await appendLedgerEntry({
        employeeEmail: session.email,
        leaveTypeCode: res.request.metadata.leaveTypeCode,
        type: "unlock",
        amount: Number(res.request.metadata.days),
        reason: "Withdrawn by employee",
        referenceId: res.request.id,
        actorEmail: session.email,
      });
    }
    const refreshed = await getEmployeeLeavePortalData(
      employee || { email: session.email, department: session.department }
    );
    return NextResponse.json({ message: "Request withdrawn.", ...refreshed });
  }

  return NextResponse.json({ message: "Unknown action." }, { status: 400 });
}
