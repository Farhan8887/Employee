import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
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
    result.requests.map((reqItem) =>
      createEmployeeNotification({
        employeeEmail: reqItem.employeeEmail,
        requestId: reqItem.id,
        title: `${reqItem.requestType} ${reqItem.status}`,
        message: reqItem.adminNote
          ? `Admin (${admin.email}) marked your ${reqItem.requestType} as ${reqItem.status}: "${reqItem.adminNote}"`
          : `Admin (${admin.email}) marked your ${reqItem.requestType} as ${reqItem.status}.`,
        status: reqItem.status,
      })
    )
  );

  return NextResponse.json({
    message: `${result.updatedCount} request(s) updated.`,
    updatedCount: result.updatedCount,
    requests: result.requests,
  });
}
