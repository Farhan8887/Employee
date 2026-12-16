import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { appendLedgerEntry } from "@/lib/leave-management";
import { createEmployeeNotification } from "@/lib/notifications";
import { bulkUpdateEmployeeRequests } from "@/lib/requests";

export async function POST(request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { message: "Admin authentication required." },
      { status: 401 }
    );
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const result = await bulkUpdateEmployeeRequests(
    payload?.ids,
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

  await Promise.all(
    result.requests.map(async (reqItem) => {
      if (
        reqItem.category === "leave" &&
        reqItem.metadata?.leaveTypeCode &&
        reqItem.metadata?.days
      ) {
        const days = Number(reqItem.metadata.days);
        const code = reqItem.metadata.leaveTypeCode;
        if (reqItem.status === "Approved" || reqItem.status === "Rejected") {
          await appendLedgerEntry({
            employeeEmail: reqItem.employeeEmail,
            leaveTypeCode: code,
            type: "unlock",
            amount: days,
            reason: `Bulk ${reqItem.status} by ${admin.email}`,
            referenceId: reqItem.id,
            idempotencyKey: `unlock:${reqItem.id}:${reqItem.status}`,
            actorEmail: admin.email,
          });
        }
        if (reqItem.status === "Approved") {
          await appendLedgerEntry({
            employeeEmail: reqItem.employeeEmail,
            leaveTypeCode: code,
            type: "debit",
            amount: days,
            reason: `Leave approved (${reqItem.dateRange || reqItem.title})`,
            referenceId: reqItem.id,
            idempotencyKey: `debit:${reqItem.id}`,
            actorEmail: admin.email,
          });
        }
      }

      return createEmployeeNotification({
        employeeEmail: reqItem.employeeEmail,
        requestId: reqItem.id,
        title: `${reqItem.requestType} ${reqItem.status}`,
        message: reqItem.adminNote
          ? `Admin (${admin.email}) marked your ${reqItem.requestType} as ${reqItem.status}: "${reqItem.adminNote}"`
          : `Admin (${admin.email}) marked your ${reqItem.requestType} as ${reqItem.status}.`,
        status: reqItem.status,
      });
    })
  );

  return NextResponse.json({
    message: `${result.updatedCount} request(s) updated.`,
    updatedCount: result.updatedCount,
    requests: result.requests,
  });
}
