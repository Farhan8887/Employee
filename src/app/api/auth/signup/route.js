import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
} from "@/lib/auth";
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

    const token = createSessionToken(result.user);
    const response = NextResponse.json(
      {
        ok: true,
        message: result.message,
        user: result.user,
      },
      { status: 201 }
    );
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions()
    );

    return response;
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
