import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "staffportal_session";
export const ADMIN_COOKIE_NAME = "staffportal_admin";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getAuthSecret() {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) {
    return configured;
  }
  const seed = process.env.MONGODB_URI?.trim() || "staffportal-dev-secret";
  return crypto
    .createHmac("sha256", "staffportal-session-key")
    .update(seed)
    .digest("hex");
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== "string" || typeof storedHash !== "string") {
    return false;
  }
  const parts = storedHash.split(":");
  if (parts.length !== 2) {
    return false;
  }
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function signJwtInput(signingInput) {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(signingInput)
    .digest("base64url");
}

export function createSessionToken(employee) {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const expSeconds = nowSeconds + Math.floor(SESSION_TTL_MS / 1000);
  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    sub: String(employee.id),
    email: employee.email,
    name: `${employee.firstName} ${employee.lastName}`.trim(),
    employeeCode: employee.employeeCode || "",
    department: employee.department || "",
    status: employee.status || "Registered",
    iat: nowSeconds,
    exp: expSeconds,
  };
  const encodedHeader = Buffer.from(JSON.stringify(header), "utf8").toString(
    "base64url"
  );
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = signJwtInput(signingInput);
  return `${signingInput}.${signature}`;
}

export function verifySessionToken(token) {
  if (typeof token !== "string" || !token.includes(".")) {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }
  const [encodedHeader, encodedPayload, providedSig] = parts;
  if (!encodedHeader || !encodedPayload || !providedSig) {
    return null;
  }

  const expectedSig = signJwtInput(`${encodedHeader}.${encodedPayload}`);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const header = JSON.parse(
      Buffer.from(encodedHeader, "base64url").toString("utf8")
    );
    if (header?.alg !== "HS256") {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    );
    if (
      !parsed ||
      typeof parsed.exp !== "number" ||
      parsed.exp * 1000 <= Date.now()
    ) {
      return null;
    }
    return {
      id: parsed.sub,
      email: parsed.email,
      name: parsed.name,
      employeeCode: parsed.employeeCode || "",
      department: parsed.department || "",
      status: parsed.status || "Registered",
    };
  } catch {
    return null;
  }
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return verifySessionToken(rawToken);
  } catch {
    return null;
  }
}

export async function getSessionToken() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return verifySessionToken(rawToken) ? rawToken : null;
  } catch {
    return null;
  }
}

export function createAdminSessionToken(adminEmail) {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const expSeconds = nowSeconds + Math.floor(SESSION_TTL_MS / 1000);
  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    sub: "admin",
    role: "admin",
    email: adminEmail,
    iat: nowSeconds,
    exp: expSeconds,
  };
  const encodedHeader = Buffer.from(JSON.stringify(header), "utf8").toString(
    "base64url"
  );
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = signJwtInput(signingInput);
  return `${signingInput}.${signature}`;
}

export function verifyAdminSessionToken(token) {
  if (typeof token !== "string" || !token.includes(".")) {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }
  const [encodedHeader, encodedPayload, providedSig] = parts;
  if (!encodedHeader || !encodedPayload || !providedSig) {
    return null;
  }
  const expectedSig = signJwtInput(`${encodedHeader}.${encodedPayload}`);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    );
    if (
      !parsed ||
      parsed.role !== "admin" ||
      typeof parsed.exp !== "number" ||
      parsed.exp * 1000 <= Date.now()
    ) {
      return null;
    }
    return { email: parsed.email, role: "admin" };
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    return verifyAdminSessionToken(rawToken);
  } catch {
    return null;
  }
}
