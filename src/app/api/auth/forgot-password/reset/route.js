import { NextResponse } from "next/server";
import { resetPasswordWithOtp } from "@/lib/otp";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await resetPasswordWithOtp(
      body?.email,
      body?.otp,
      body?.newPassword,
      body?.confirmPassword
    );

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to reset password right now." },
      { status: 500 }
    );
  }
}
