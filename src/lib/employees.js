import { hashPassword, verifyPassword } from "./auth";
import { toPlainEmployee } from "./db";
import { prisma } from "./prisma";
import {
  formatDateToDDMMYYYY,
  getEmailValidationError,
  validateEmployeeInput,
} from "./validation";

function emptyToNull(value) {
  return value ? value : null;
}

function isValidObjectId(id) {
  return typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
}

async function generateNextEmployeeCode() {
  for (;;) {
    const counterDoc = await prisma.counter.upsert({
      where: { id: "employeeCode" },
      create: { id: "employeeCode", seq: 1 },
      update: { seq: { increment: 1 } },
    });
    const seq = Number(counterDoc?.seq ?? 1);
    const candidate = `EMP-${1000 + seq}`;

    const existing = await prisma.employee.findUnique({
      where: { employeeCode: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
  }
}

export async function createEmployee(rawInput) {
  const validation = validateEmployeeInput(rawInput);
  if (!validation.valid) {
    return {
      ok: false,
      status: 400,
      message: "Please fix the highlighted validation errors.",
      errors: validation.errors,
    };
  }

  const data = validation.data;
  const now = new Date();

  try {
    const employeeCode =
      data.employeeCode || (await generateNextEmployeeCode());
    const existingUser = data.password
      ? null
      : await prisma.user.findUnique({
          where: { email: data.email },
          select: { passwordHash: true },
        });
    const passwordHash = data.password
      ? hashPassword(data.password)
      : existingUser?.passwordHash || null;

    const created = await prisma.employee.create({
      data: {
        employeeCode,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        emailVerified: true,
        emailVerifiedAt: now,
        passwordHash,
        phone: data.phone,
        gender: data.gender,
        age: Number(data.age),
        dateOfBirth: emptyToNull(data.dateOfBirth),
        department: data.department || "General",
        jobTitle: data.jobTitle || "Employee",
        employmentType: data.employmentType || "Full-time",
        workMode: data.workMode || "Onsite",
        status: "Active",
        startDate:
          data.startDate ||
          formatDateToDDMMYYYY(now.toLocaleDateString("en-CA")),
        address: emptyToNull(data.address),
        city: emptyToNull(data.city),
        country: emptyToNull(data.country),
        emergencyContactName: emptyToNull(data.emergencyContactName),
        emergencyContactPhone: emptyToNull(data.emergencyContactPhone),
        bankName: emptyToNull(data.bankName),
        bankAccountNumber: emptyToNull(data.bankAccountNumber),
        ifscCode: emptyToNull(data.ifscCode),
        dependentName: emptyToNull(
          data.dependents[0]?.name || data.dependentName
        ),
        dependentRelation: emptyToNull(
          data.dependents[0]?.relation || data.dependentRelation
        ),
        dependents: data.dependents,
      },
    });

    await prisma.user.updateMany({
      where: { email: data.email },
      data: { status: "Active" },
    });

    return {
      ok: true,
      status: 201,
      employee: toPlainEmployee(created),
    };
  } catch (error) {
    if (error?.code === "P2002" || error?.code === 11000) {
      const target = Array.isArray(error?.meta?.target)
        ? error.meta.target.join(",")
        : String(error?.meta?.target || "");
      const msg = error?.message || "";

      if (target.includes("email") || msg.includes("email")) {
        return {
          ok: false,
          status: 409,
          message: "An employee with this email address already exists.",
          errors: {
            email: "This email address is already registered.",
          },
        };
      }

      if (target.includes("employeeCode") || msg.includes("employeeCode")) {
        return {
          ok: false,
          status: 409,
          message: "This employee code is already assigned.",
          errors: {
            employeeCode: "This employee code is already assigned.",
          },
        };
      }
    }

    throw error;
  }
}

export async function listEmployees({
  query = "",
  department = "",
  employmentType = "",
} = {}) {
  const where = {};

  const trimmedQuery = typeof query === "string" ? query.trim() : "";
  if (trimmedQuery) {
    const queryParts = trimmedQuery.split(/\s+/).filter(Boolean);
    where.OR = [
      { firstName: { contains: trimmedQuery, mode: "insensitive" } },
      { lastName: { contains: trimmedQuery, mode: "insensitive" } },
      ...(queryParts.length > 1
        ? [
            {
              AND: queryParts.map((part) => ({
                OR: [
                  { firstName: { contains: part, mode: "insensitive" } },
                  { lastName: { contains: part, mode: "insensitive" } },
                ],
              })),
            },
          ]
        : []),
      { email: { contains: trimmedQuery, mode: "insensitive" } },
      { employeeCode: { contains: trimmedQuery, mode: "insensitive" } },
      { jobTitle: { contains: trimmedQuery, mode: "insensitive" } },
      { gender: { contains: trimmedQuery, mode: "insensitive" } },
    ];
  }

  if (department && department !== "all") {
    where.department = department;
  }

  if (employmentType && employmentType !== "all") {
    where.employmentType = employmentType;
  }

  const docs = await prisma.employee.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  return docs.map(toPlainEmployee);
}

export async function getEmployeeSummary() {
  const [totalCount, recentDocs] = await Promise.all([
    prisma.employee.count(),
    prisma.employee.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 5,
    }),
  ]);

  return {
    totalCount,
    recentEmployees: recentDocs.map(toPlainEmployee),
  };
}

export async function getEmployeeById(id) {
  if (!isValidObjectId(id)) {
    return null;
  }
  const doc = await prisma.employee.findUnique({ where: { id } });
  return toPlainEmployee(doc);
}

export async function deleteEmployeeById(id) {
  if (!isValidObjectId(id)) {
    return false;
  }
  try {
    await prisma.employee.delete({ where: { id } });
    return true;
  } catch (error) {
    if (error?.code === "P2025") {
      return false;
    }
    throw error;
  }
}

export async function authenticateEmployeeByPassword(rawEmail, rawPassword) {
  const email =
    typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  const password = typeof rawPassword === "string" ? rawPassword : "";

  const emailError = getEmailValidationError(email);
  if (emailError) {
    return {
      ok: false,
      status: 400,
      message: emailError,
      errors: { email: emailError },
    };
  }

  if (!password) {
    return {
      ok: false,
      status: 400,
      message: "Password is required.",
      errors: { password: "Password is required." },
    };
  }

  const employeeDoc = await prisma.employee.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });
  const userDoc = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: {
      id: true,
      fullName: true,
      firstName: true,
      lastName: true,
      email: true,
      status: true,
      passwordHash: true,
    },
  });

  if (!employeeDoc && !userDoc) {
    return {
      ok: false,
      status: 401,
      message: "Invalid email or password.",
    };
  }

  const empHash = employeeDoc?.passwordHash;
  const userHash = userDoc?.passwordHash;

  if (!empHash && !userHash) {
    return {
      ok: false,
      status: 400,
      message:
        "This account does not have a password set yet. Use 'Forgot password?' to set one.",
    };
  }

  const valid =
    (empHash ? verifyPassword(password, empHash) : false) ||
    (userHash ? verifyPassword(password, userHash) : false);
  if (!valid) {
    return {
      ok: false,
      status: 401,
      message: "Invalid email or password.",
    };
  }

  if (!employeeDoc) {
    return {
      ok: true,
      status: 200,
      needsRegistration: true,
      employee: {
        id: userDoc.id,
        firstName: userDoc.firstName || userDoc.fullName || "",
        lastName: userDoc.lastName || "",
        email: userDoc.email,
        employeeCode: "",
        department: "",
        status: userDoc.status || "Active",
      },
    };
  }

  return {
    ok: true,
    status: 200,
    needsRegistration: false,
    employee: toPlainEmployee(employeeDoc),
  };
}
