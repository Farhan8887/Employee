import { hashPassword, verifyPassword } from "./auth";
import { ObjectId } from "./mongo-driver";
import { getEmployeesCollection, toPlainEmployee } from "./db";
import {
  consumeEmailVerification,
  findValidEmailVerification,
} from "./otp";
import { getEmailValidationError, validateEmployeeInput } from "./validation";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function emptyToNull(value) {
  return value ? value : null;
}

async function generateNextEmployeeCode(db, employees) {
  const counters = db.collection("counters");

  for (;;) {
    const counterDoc = await counters.findOneAndUpdate(
      { _id: "employeeCode" },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: "after" }
    );
    const seq = Number(counterDoc?.seq ?? 1);
    const candidate = `EMP-${1000 + seq}`;

    const existing = await employees.findOne(
      { employeeCode: candidate },
      { projection: { _id: 1 } }
    );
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

  const { db, employees } = await getEmployeesCollection();
  const data = validation.data;
  const verificationToken =
    typeof rawInput?.verificationToken === "string"
      ? rawInput.verificationToken.trim()
      : "";

  const verificationDoc = await findValidEmailVerification(
    data.email,
    verificationToken
  );

  if (!verificationDoc) {
    return {
      ok: false,
      status: 403,
      message:
        "Please verify your email address with the OTP before registering.",
      errors: {
        email: "Email must be verified with an OTP before registration.",
      },
    };
  }

  const now = new Date();

  try {
    const employeeCode =
      data.employeeCode || (await generateNextEmployeeCode(db, employees));

    const doc = {
      employeeCode,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      emailVerified: true,
      emailVerifiedAt: verificationDoc.verifiedAt || now,
      passwordHash: hashPassword(data.password),
      phone: data.phone,
      gender: data.gender,
      age: Number(data.age),
      dateOfBirth: emptyToNull(data.dateOfBirth),
      department: data.department,
      jobTitle: data.jobTitle,
      employmentType: data.employmentType,
      workMode: data.workMode,
      status: "Active",
      startDate: data.startDate,
      address: emptyToNull(data.address),
      city: emptyToNull(data.city),
      country: emptyToNull(data.country),
      emergencyContactName: emptyToNull(data.emergencyContactName),
      emergencyContactPhone: emptyToNull(data.emergencyContactPhone),
      createdAt: now,
      updatedAt: now,
    };

    const result = await employees.insertOne(doc);
    await db
      .collection("users")
      .updateOne(
        { email: data.email },
        { $set: { status: "Active", updatedAt: now } }
      );
    await consumeEmailVerification(data.email);

    return {
      ok: true,
      status: 201,
      employee: toPlainEmployee({ ...doc, _id: result.insertedId }),
    };
  } catch (error) {
    if (error?.code === 11000) {
      const keyPattern = error.keyPattern || {};
      const msg = String(error.message || "");

      if (keyPattern.email || msg.includes("email")) {
        return {
          ok: false,
          status: 409,
          message: "An employee with this email address is already registered.",
          errors: {
            email: "This email address is already registered.",
          },
        };
      }

      if (keyPattern.employeeCode || msg.includes("employeeCode")) {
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
  const { employees } = await getEmployeesCollection();
  const filter = {};

  const trimmedQuery = typeof query === "string" ? query.trim() : "";
  if (trimmedQuery) {
    const pattern = escapeRegex(trimmedQuery);
    const regex = new RegExp(pattern, "i");
    filter.$or = [
      { firstName: regex },
      { lastName: regex },
      {
        $expr: {
          $regexMatch: {
            input: { $concat: ["$firstName", " ", "$lastName"] },
            regex: pattern,
            options: "i",
          },
        },
      },
      { email: regex },
      { employeeCode: regex },
      { jobTitle: regex },
      { gender: regex },
    ];
  }

  if (department && department !== "all") {
    filter.department = department;
  }

  if (employmentType && employmentType !== "all") {
    filter.employmentType = employmentType;
  }

  const docs = await employees
    .find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .toArray();

  return docs.map(toPlainEmployee);
}

export async function getEmployeeSummary() {
  const { employees } = await getEmployeesCollection();
  const [totalCount, recentDocs] = await Promise.all([
    employees.countDocuments(),
    employees.find({}).sort({ createdAt: -1, _id: -1 }).limit(5).toArray(),
  ]);

  return {
    totalCount,
    recentEmployees: recentDocs.map(toPlainEmployee),
  };
}

export async function getEmployeeById(id) {
  if (!id || !ObjectId.isValid(id)) {
    return null;
  }
  const { employees } = await getEmployeesCollection();
  const doc = await employees.findOne({ _id: new ObjectId(id) });
  return toPlainEmployee(doc);
}

export async function deleteEmployeeById(id) {
  if (!id || !ObjectId.isValid(id)) {
    return false;
  }
  const { employees } = await getEmployeesCollection();
  const result = await employees.deleteOne({ _id: new ObjectId(id) });
  return result.deletedCount > 0;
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

  const { db, employees } = await getEmployeesCollection();
  const users = db.collection("users");
  const employeeDoc = await employees.findOne({ email });
  const userDoc = employeeDoc ? null : await users.findOne({ email });
  const account = employeeDoc || userDoc;

  if (!account) {
    return {
      ok: false,
      status: 401,
      message: "Invalid email or password.",
    };
  }

  if (!account.passwordHash) {
    return {
      ok: false,
      status: 400,
      message:
        "This account does not have a password set yet. Use 'Forgot password?' to set one.",
    };
  }

  const valid = verifyPassword(password, account.passwordHash);
  if (!valid) {
    return {
      ok: false,
      status: 401,
      message: "Invalid email or password.",
    };
  }

  const plainAccount = employeeDoc
    ? toPlainEmployee(employeeDoc)
    : {
        id: userDoc._id.toString(),
        firstName: userDoc.firstName || userDoc.fullName || "",
        lastName: userDoc.lastName || "",
        email: userDoc.email,
        employeeCode: "",
        department: "",
        status: userDoc.status || "Registered",
      };

  return {
    ok: true,
    status: 200,
    employee: plainAccount,
  };
}
