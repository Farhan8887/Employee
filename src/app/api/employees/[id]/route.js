import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getAdminSession,
  getSessionCookieOptions,
  getSessionUser,
} from "@/lib/auth";
import { deleteEmployeeById, getEmployeeById } from "@/lib/employees";
import { createEmployeeNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { toPlainEmployee } from "@/lib/db";
import { sendRoleAssignmentEmail } from "@/lib/mailer";
import { validateEmployeeInput } from "@/lib/validation";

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
  const isReopen = payload?.reopenForm === true;
  if (isReopen) {
    data.status = "Form Reopened";
  }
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

    if (isReopen) {
      await createEmployeeNotification({
        employeeEmail: plainEmployee.email,
        requestId: plainEmployee.id,
        title: "Employee Form Reopened",
        message:
          typeof payload?.reopenReason === "string" &&
          payload.reopenReason.trim()
            ? `Admin reopened your Employee Form: "${payload.reopenReason.trim()}". Please update your details in Complete Your Profile.`
            : "Admin reopened your Employee Form. Please update and resubmit your details in Complete Your Profile.",
        status: "Form Reopened",
      });

      return NextResponse.json({
        message: "Employee form reopened and employee notified.",
        employee: plainEmployee,
      });
    }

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

export async function PUT(request, context) {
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

  const { id } = await context.params;
  const existing = await getEmployeeById(id);
  if (!existing) {
    return NextResponse.json(
      { message: "Employee not found." },
      { status: 404 }
    );
  }
  if (
    !admin &&
    existing.email.toLowerCase() !== (session.email || "").toLowerCase()
  ) {
    return NextResponse.json(
      { message: "You can only update your own profile." },
      { status: 403 }
    );
  }
  if (!admin && existing.status !== "Form Reopened") {
    return NextResponse.json(
      {
        message:
          "Your employee form is locked. Ask an administrator to reopen it before making changes.",
      },
      { status: 403 }
    );
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const { data, errors } = validateEmployeeInput({
    ...existing,
    ...payload,
    email: existing.email,
    status: "Active",
  });
  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { message: "Please fix the highlighted validation errors.", errors },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.employee.update({
      where: { id },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        gender: data.gender,
        age: Number(data.age),
        dateOfBirth: data.dateOfBirth,
        address: data.address,
        city: data.city,
        country: data.country,
        emergencyContactName: data.emergencyContactName,
        emergencyContactPhone: data.emergencyContactPhone,
        bankName: data.bankName,
        bankAccountNumber: data.bankAccountNumber,
        ifscCode: data.ifscCode,
        dependentName: data.dependentName,
        dependentRelation: data.dependentRelation,
        dependents: data.dependents,
        status: "Active",
      },
    });

    revalidatePath("/admin");
    revalidatePath("/dashboard");
    revalidatePath("/employees");

    const plainEmployee = toPlainEmployee(updated);
    const response = NextResponse.json({
      message: "Employee profile updated successfully.",
      employee: plainEmployee,
    });

    if (!admin && session) {
      const token = createSessionToken(plainEmployee);
      response.cookies.set(
        SESSION_COOKIE_NAME,
        token,
        getSessionCookieOptions()
      );
    }

    return response;
  } catch (error) {
    console.error("Failed to update employee profile:", error);
    return NextResponse.json(
      { message: "Unable to update employee profile." },
      { status: 500 }
    );
  }
}
