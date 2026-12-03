import { NextResponse } from "next/server";
import { createUserAccount } from "@/lib/users";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await createUserAccount(body);

    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message: result.message,
        user: result.user,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/auth/signup error:", error);
    const details =
      process.env.NODE_ENV !== "production" && error?.message
        ? ` (${error.message})`
        : "";
    return NextResponse.json(
      { error: `Unable to create account right now.${details}` },
      { status: 500 }
    );
  }
}
