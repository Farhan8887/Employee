import { NextResponse } from "next/server";
import { getAdminSession, getSessionUser } from "@/lib/auth";
import { createEmployeeNotification } from "@/lib/notifications";
import { listEmployeePayrolls, upsertEmployeePayroll } from "@/lib/payroll";

export async function GET() {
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

  const payrolls = await listEmployeePayrolls(admin ? "" : session.email);
  return NextResponse.json({ payrolls });
}

export async function POST(request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { message: "Admin authentication required." },
      { status: 401 }
    );
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON." }, { status: 400 });
  }

  const res = await upsertEmployeePayroll(payload, admin.email);
  if (!res.ok) {
    return NextResponse.json({ message: res.message }, { status: res.status });
  }

  await createEmployeeNotification({
    employeeEmail: res.payroll.employeeEmail,
    requestId: res.payroll.id,
    title: "Payroll & Tax Structure Updated",
    message: `Admin updated your Annual CTC (₹${res.payroll.annualCtc.toLocaleString("en-IN")}) under ${res.payroll.taxRegime}. Net monthly pay: ₹${res.payroll.netMonthly.toLocaleString("en-IN")}.`,
    status: "Updated",
  });

  return NextResponse.json({
    message: "Payroll & tax settings saved.",
    payroll: res.payroll,
  });
}
