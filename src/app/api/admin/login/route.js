import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getSessionCookieOptions,
} from "@/lib/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    const expectedEmail = (
      process.env.ADMIN_EMAIL || "staffadmin@gmail.com"
    ).toLowerCase();
    const expectedPassword = process.env.ADMIN_PASSWORD || "Admin@123";

    if (email !== expectedEmail || password !== expectedPassword) {
      return NextResponse.json(
        { error: "Invalid admin email or password." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(expectedEmail);
    const response = NextResponse.json({
      ok: true,
      message: "Signed in to Admin Portal.",
      admin: { email: expectedEmail, role: "admin" },
    });
    response.cookies.set(ADMIN_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in to Admin Portal." },
      { status: 500 }
    );
  }
}
