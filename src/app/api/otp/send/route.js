import { NextResponse } from "next/server";
import { sendEmailOtp } from "@/lib/otp";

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
    const result = await sendEmailOtp(payload?.email);
    if (!result.ok) {
      return NextResponse.json(
        {
          message: result.message,
          errors: result.errors,
          retryAfterSeconds: result.retryAfterSeconds,
          dailyLimit: result.dailyLimit,
          dailyRemaining: result.dailyRemaining,
        },
        { status: result.status }
      );
    }

    return NextResponse.json({
      message: result.message,
      email: result.email,
      provider: result.provider,
      cooldownSeconds: result.cooldownSeconds,
      expiresInMinutes: result.expiresInMinutes,
      dailyLimit: result.dailyLimit,
      dailyRemaining: result.dailyRemaining,
    });
  } catch (error) {
    console.error("Failed to send OTP email:", error);
    return NextResponse.json(
      { message: "Unable to send verification code right now." },
      { status: 500 }
    );
  }
}
