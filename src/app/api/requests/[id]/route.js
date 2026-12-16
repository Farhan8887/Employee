import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { appendLedgerEntry } from "@/lib/leave-management";
import { createEmployeeNotification } from "@/lib/notifications";
import { updateEmployeeRequestStatus } from "@/lib/requests";

export async function PATCH(request, context) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { message: "Admin authentication required." },
      { status: 401 }
    );
  }

  const params = await context.params;
  const id = params?.id;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const result = await updateEmployeeRequestStatus(
    id,
    payload?.status,
    payload?.adminNote,
    admin.email
  );

  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status }
    );
  }

  const reqDoc = result.request;
  if (
    reqDoc.category === "leave" &&
    reqDoc.metadata?.leaveTypeCode &&
    reqDoc.metadata?.days
  ) {
    const days = Number(reqDoc.metadata.days);
    const code = reqDoc.metadata.leaveTypeCode;
    if (reqDoc.status === "Approved" || reqDoc.status === "Rejected") {
      await appendLedgerEntry({
        employeeEmail: reqDoc.employeeEmail,
        leaveTypeCode: code,
        type: "unlock",
        amount: days,
        reason: `Request ${reqDoc.status} by ${admin.email}`,
        referenceId: reqDoc.id,
        idempotencyKey: `unlock:${reqDoc.id}:${reqDoc.status}`,
        actorEmail: admin.email,
      });
    }
    if (reqDoc.status === "Approved") {
      await appendLedgerEntry({
        employeeEmail: reqDoc.employeeEmail,
        leaveTypeCode: code,
        type: "debit",
        amount: days,
        reason: `Leave approved (${reqDoc.dateRange || reqDoc.title})`,
        referenceId: reqDoc.id,
        idempotencyKey: `debit:${reqDoc.id}`,
        actorEmail: admin.email,
      });
    }
  }

  await createEmployeeNotification({
    employeeEmail: result.request.employeeEmail,
    requestId: result.request.id,
    title: `${result.request.requestType} ${result.request.status}`,
    message: result.request.adminNote
      ? `Admin (${admin.email}) marked your ${result.request.requestType} as ${result.request.status}: "${result.request.adminNote}"`
      : `Admin (${admin.email}) marked your ${result.request.requestType} as ${result.request.status}.`,
    status: result.request.status,
  });

  return NextResponse.json({
    message: "Request status updated.",
    request: result.request,
  });
}
