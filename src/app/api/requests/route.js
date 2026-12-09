import { NextResponse } from "next/server";
import { getAdminSession, getSessionUser } from "@/lib/auth";
import {
  createEmployeeRequest,
  listEmployeeRequests,
} from "@/lib/requests";

export async function GET(request) {
  try {
    const [admin, session] = await Promise.all([
      getAdminSession(),
      getSessionUser(),
    ]);

    if (!admin && !session) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || "";
    const emailParam = searchParams.get("email") || "";

    const email = admin ? emailParam : session.email;
    const requests = await listEmployeeRequests({ email, category });

    return NextResponse.json({
      requests,
      total: requests.length,
    });
  } catch (error) {
    console.error("Failed to fetch employee requests:", error);
    return NextResponse.json(
      { message: "Unable to load employee requests." },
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
    const [admin, session] = await Promise.all([
      getAdminSession(),
      getSessionUser(),
    ]);

    if (!admin && !session) {
      return NextResponse.json(
        { message: "Please sign in to submit a request." },
        { status: 401 }
      );
    }

    const input = {
      ...payload,
      employeeId: payload.employeeId || session?.id || null,
      employeeCode: payload.employeeCode || session?.employeeCode || "",
      employeeName: payload.employeeName || session?.name || "Employee",
      employeeEmail:
        (admin && payload.employeeEmail) || session?.email || "",
      department: payload.department || session?.department || "",
    };

    const result = await createEmployeeRequest(input);
    if (!result.ok) {
      return NextResponse.json(
        { message: result.message },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        message: "Request submitted successfully.",
        request: result.request,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create employee request:", error);
    return NextResponse.json(
      { message: error?.message || "Unable to submit request." },
      { status: 500 }
    );
  }
}
