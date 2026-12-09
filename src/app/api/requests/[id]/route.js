import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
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
    payload?.adminNote
  );

  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status }
    );
  }

  return NextResponse.json({
    message: "Request status updated.",
    request: result.request,
  });
}
