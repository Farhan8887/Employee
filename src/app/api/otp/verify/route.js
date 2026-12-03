import { NextResponse } from "next/server";
import { verifyEmailOtp } from "@/lib/otp";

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
    const result = await verifyEmailOtp(payload?.email, payload?.otp);
    if (!result.ok) {
      return NextResponse.json(
        { message: result.message },
        { status: result.status }
      );
    }

    return NextResponse.json({
      message: result.message,
      email: result.email,
      verificationToken: result.verificationToken,
    });
  } catch (error) {
    console.error("Failed to verify OTP:", error);
    return NextResponse.json(
      { message: "Unable to verify OTP right now." },
      { status: 500 }
    );
  }
}
