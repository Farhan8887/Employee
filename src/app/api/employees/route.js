import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
} from "@/lib/auth";
import { createEmployee, listEmployees } from "@/lib/employees";
import { prisma } from "@/lib/prisma";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || "";
    const department = searchParams.get("department") || "";
    const employmentType = searchParams.get("employmentType") || "";

    const employees = await listEmployees({
      query,
      department,
      employmentType,
    });
    return NextResponse.json({
      employees,
      total: employees.length,
    });
  } catch (error) {
    console.error("Failed to fetch employees:", error);
    return NextResponse.json(
      { message: "Unable to load employees from the database." },
      { status: 500 }
    );
  }
}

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

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json(
      { message: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  try {
    const result = await createEmployee({
      ...payload,
      status: payload.status || "Active",
    });
    if (!result.ok) {
      return NextResponse.json(
        {
          message: result.message,
          errors: result.errors,
        },
        { status: result.status }
      );
    }

    revalidatePath("/");
    revalidatePath("/register");
    revalidatePath("/employees");
    revalidatePath("/welcome");

    await prisma.user
      .updateMany({
        where: { email: result.employee.email },
        data: { status: "Active" },
      })
      .catch(() => {});

    const response = NextResponse.json(
      {
        message: "Employee registered successfully.",
        employee: result.employee,
      },
      { status: 201 }
    );

    const token = createSessionToken(result.employee);
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions()
    );

    return response;
  } catch (error) {
    console.error("Failed to create employee:", error);
    return NextResponse.json(
      { message: "Unable to save employee record in the database." },
      { status: 500 }
    );
  }
}
