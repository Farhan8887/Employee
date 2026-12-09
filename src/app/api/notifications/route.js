import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  listEmployeeNotifications,
  markNotificationRead,
} from "@/lib/notifications";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 }
    );
  }

  const notifications = await listEmployeeNotifications(session.email);
  return NextResponse.json({ notifications });
}

export async function PATCH(request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json(
      { message: "Authentication required." },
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

  const ok = await markNotificationRead(payload?.id, session.email);
  return NextResponse.json({ ok });
}
