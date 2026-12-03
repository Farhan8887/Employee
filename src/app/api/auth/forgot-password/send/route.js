import { NextResponse } from "next/server";
import { sendPasswordResetOtp } from "@/lib/otp";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await sendPasswordResetOtp(body?.email);

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          retryAfterSeconds: result.retryAfterSeconds,
        },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to send password reset OTP right now." },
      { status: 500 }
    );
  }
}
