import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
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
