import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
} from "@/lib/auth";
import { verifyLoginOtp } from "@/lib/otp";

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
    const result = await verifyLoginOtp(payload?.email, payload?.otp);
    if (!result.ok) {
      return NextResponse.json(
        { message: result.message },
        { status: result.status }
      );
    }

    const token = createSessionToken(result.employee);
    const response = NextResponse.json({
      message: "Signed in successfully.",
      employee: result.employee,
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    console.error("Failed to verify login OTP:", error);
    return NextResponse.json(
      { message: "Unable to verify login OTP right now." },
      { status: 500 }
    );
  }
}
