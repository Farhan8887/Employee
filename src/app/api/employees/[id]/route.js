import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteEmployeeById, getEmployeeById } from "@/lib/employees";
import { prisma } from "@/lib/prisma";
import { toPlainEmployee } from "@/lib/db";
import { sendRoleAssignmentEmail } from "@/lib/mailer";

export async function GET(_request, context) {
  try {
    const { id } = await context.params;
    const employee = await getEmployeeById(id);

    if (!employee) {
      return NextResponse.json(
        { message: "Employee not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ employee });
  } catch (error) {
    console.error("Failed to load employee:", error);
    return NextResponse.json(
      { message: "Unable to load employee record." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  try {
    const { id } = await context.params;
    const deleted = await deleteEmployeeById(id);

    if (!deleted) {
      return NextResponse.json(
        { message: "Employee not found." },
        { status: 404 }
      );
    }

    revalidatePath("/");
    revalidatePath("/register");
    revalidatePath("/employees");

    return NextResponse.json({
      message: "Employee record deleted.",
    });
  } catch (error) {
    console.error("Failed to delete employee:", error);
    return NextResponse.json(
      { message: "Unable to delete employee record." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { message: "Admin authentication required." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const data = {};
  if (typeof payload?.employeeCode === "string" && payload.employeeCode.trim()) {
    data.employeeCode = payload.employeeCode.trim().toUpperCase();
  }
  if (typeof payload?.department === "string" && payload.department.trim()) {
    data.department = payload.department.trim();
  }
  if (typeof payload?.jobTitle === "string" && payload.jobTitle.trim()) {
    data.jobTitle = payload.jobTitle.trim();
  }
  if (typeof payload?.employmentType === "string" && payload.employmentType.trim()) {
    data.employmentType = payload.employmentType.trim();
  }
  if (typeof payload?.workMode === "string" && payload.workMode.trim()) {
    data.workMode = payload.workMode.trim();
  }
  if (typeof payload?.startDate === "string" && payload.startDate.trim()) {
    data.startDate = payload.startDate.trim();
  }
  if (typeof payload?.status === "string" && payload.status.trim()) {
    data.status = payload.status.trim();
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { message: "No role or employment fields provided." },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.employee.update({
      where: { id },
      data,
    });

    revalidatePath("/admin");
    revalidatePath("/dashboard");
    revalidatePath("/employees");

    const plainEmployee = toPlainEmployee(updated);
    let emailResult = { ok: false };
    try {
      emailResult = await sendRoleAssignmentEmail({
        toEmail: plainEmployee.email,
        employeeName: `${plainEmployee.firstName} ${plainEmployee.lastName}`.trim(),
        employeeCode: plainEmployee.employeeCode,
        department: plainEmployee.department,
        jobTitle: plainEmployee.jobTitle,
        employmentType: plainEmployee.employmentType,
        workMode: plainEmployee.workMode,
        startDate: plainEmployee.startDate,
        status: plainEmployee.status,
      });
    } catch {
      emailResult = { ok: false };
    }

    return NextResponse.json({
      message: emailResult.ok
        ? "Role & employment details updated and email sent to employee."
        : "Role & employment details updated (email notification could not be sent).",
      emailSent: Boolean(emailResult.ok),
      employee: plainEmployee,
    });
  } catch (error) {
    console.error("Failed to update employee role details:", error);
    return NextResponse.json(
      { message: "Unable to update employee role details." },
      { status: 500 }
    );
  }
}
