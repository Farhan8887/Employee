import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
} from "@/lib/auth";
import { authenticateEmployeeByPassword } from "@/lib/employees";

export async function POST(request) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  try {
    const result = await authenticateEmployeeByPassword(
      payload?.email,
      payload?.password
    );
    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.message,
          message: result.message,
          errors: result.errors,
        },
        { status: result.status }
      );
    }

    const token = createSessionToken(result.employee);
    const response = NextResponse.json({
      message: "Signed in successfully.",
      needsRegistration: Boolean(result.needsRegistration),
      employee: result.employee,
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { message: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
