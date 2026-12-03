import { hashPassword } from "./auth";
import { getMongoDb, toPlainEmployee } from "./db";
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

  const db = await getMongoDb();
  const employees = db.collection("employees");
  const users = db.collection("users");
  await users.createIndex({ email: 1 }, { unique: true });

  const [existingEmployee, existingUser] = await Promise.all([
    employees.findOne({ email }, { projection: { _id: 1 } }),
    users.findOne({ email }, { projection: { _id: 1 } }),
  ]);

  if (existingEmployee || existingUser) {
    return {
      ok: false,
      status: 409,
      message: "An account with this email already exists. Please sign in.",
    };
  }

  const parts = fullName.split(/\s+/);
  const firstName = parts[0] || fullName;
  const lastName = parts.slice(1).join(" ");
  const now = new Date();

  const doc = {
    fullName,
    firstName,
    lastName,
    email,
    status: "Registered",
    passwordHash: hashPassword(password),
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await users.insertOne(doc);
    return {
      ok: true,
      status: 201,
      message: "Account created successfully! Please sign in.",
      user: {
        id: result.insertedId.toString(),
        fullName,
        firstName,
        lastName,
        email,
        status: "Registered",
      },
    };
  } catch (error) {
    if (error?.code === 11000) {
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
    const db = await getMongoDb();
    const employee = await db
      .collection("employees")
      .findOne(
        { email },
        { projection: { status: 1, employeeCode: 1, department: 1 } }
      );
    if (employee) {
      return {
        status: employee.status || "Active",
        employeeCode: employee.employeeCode || "",
        department: employee.department || "",
      };
    }

    const user = await db
      .collection("users")
      .findOne({ email }, { projection: { status: 1 } });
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
    const db = await getMongoDb();
    const doc = await db.collection("employees").findOne({ email });
    return doc ? toPlainEmployee(doc) : null;
  } catch {
    return null;
  }
}
