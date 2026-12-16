import { hashPassword } from "./auth";
import { toPlainEmployee } from "./db";
import {
  consumeEmailVerification,
  findValidEmailVerification,
} from "./otp";
import { prisma } from "./prisma";
import { MIN_PASSWORD_LENGTH, getEmailValidationError } from "./validation";

export async function createUserAccount(rawInput) {
  const fullName =
    typeof rawInput?.fullName === "string" ? rawInput.fullName.trim() : "";
  const email =
    typeof rawInput?.email === "string"
      ? rawInput.email.trim().toLowerCase()
      : "";
  const password =
    typeof rawInput?.password === "string" ? rawInput.password : "";
  const confirmPassword =
    typeof rawInput?.confirmPassword === "string"
      ? rawInput.confirmPassword
      : "";

  if (fullName.length < 2 || fullName.length > 100) {
    return {
      ok: false,
      status: 400,
      message: "Full name must be between 2 and 100 characters.",
    };
  }

  const emailError = getEmailValidationError(email);
  if (emailError) {
    return {
      ok: false,
      status: 400,
      message: emailError,
    };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      status: 400,
      message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    };
  }

  if (password !== confirmPassword) {
    return {
      ok: false,
      status: 400,
      message: "Passwords do not match.",
    };
  }

  const [existingEmployee, existingUser] = await Promise.all([
    prisma.employee.findUnique({ where: { email }, select: { id: true } }),
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
  ]);

  if (existingEmployee || existingUser) {
    return {
      ok: false,
      status: 409,
      message: "An account with this email already exists. Please sign in.",
    };
  }

  const verificationToken =
    typeof rawInput?.verificationToken === "string"
      ? rawInput.verificationToken.trim()
      : "";
  const verificationDoc = await findValidEmailVerification(
    email,
    verificationToken
  );

  if (!verificationDoc) {
    return {
      ok: false,
      status: 403,
      message: "Please verify your email address with the OTP before signing up.",
    };
  }

  const parts = fullName.split(/\s+/);
  const firstName = parts[0] || fullName;
  const lastName = parts.slice(1).join(" ");

  try {
    const created = await prisma.user.create({
      data: {
        fullName,
        firstName,
        lastName,
        email,
        status: "Registered",
        passwordHash: hashPassword(password),
      },
    });
    await consumeEmailVerification(email);

    return {
      ok: true,
      status: 201,
      message: "Account created successfully! Redirecting to employee registration...",
      user: {
        id: created.id,
        fullName: created.fullName,
        firstName: created.firstName,
        lastName: created.lastName,
        email: created.email,
        status: created.status,
      },
    };
  } catch (error) {
    if (error?.code === "P2002" || error?.code === 11000) {
      return {
        ok: false,
        status: 409,
        message: "An account with this email already exists. Please sign in.",
      };
    }
    throw error;
  }
}

export async function getAccountStatusByEmail(rawEmail) {
  const email =
    typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!email) return null;

  try {
    const employee = await prisma.employee.findUnique({
      where: { email },
      select: { status: true, employeeCode: true, department: true },
    });
    if (employee) {
      return {
        status: employee.status || "Active",
        employeeCode: employee.employeeCode || "",
        department: employee.department || "",
      };
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { status: true },
    });
    if (user) {
      return {
        status: user.status || "Registered",
        employeeCode: "",
        department: "",
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getEmployeeProfileByEmail(rawEmail) {
  const email =
    typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!email) return null;

  try {
    const doc = await prisma.employee.findUnique({ where: { email } });
    return doc ? toPlainEmployee(doc) : null;
  } catch {
    return null;
  }
}

export async function listRegisteredUsers() {
  try {
    const users = await prisma.user.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        fullName: true,
        firstName: true,
        lastName: true,
        email: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return users.map((u) => ({
      id: String(u.id),
      fullName: u.fullName || `${u.firstName} ${u.lastName}`.trim(),
      firstName: u.firstName || "",
      lastName: u.lastName || "",
      email: u.email,
      status: u.status || "Registered",
      createdAt: u.createdAt ? u.createdAt.toISOString() : null,
      updatedAt: u.updatedAt ? u.updatedAt.toISOString() : null,
    }));
  } catch {
    return [];
  }
}
