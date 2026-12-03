import { NextResponse } from "next/server";
import { sendLoginOtp } from "@/lib/otp";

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
    const result = await sendLoginOtp(payload?.email);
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
      cooldownSeconds: result.cooldownSeconds,
      dailyLimit: result.dailyLimit,
      dailyRemaining: result.dailyRemaining,
    });
  } catch (error) {
    console.error("Failed to send login OTP:", error);
    return NextResponse.json(
      { message: "Unable to send login OTP right now." },
      { status: 500 }
    );
  }
}
