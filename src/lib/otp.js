import crypto from "node:crypto";
import { hashPassword } from "./auth";
import { getEmployeesCollection, toPlainEmployee } from "./db";
import { sendOtpEmail } from "./mailer";
import {
  MIN_PASSWORD_LENGTH,
  getEmailValidationError,
  isValidEmail,
} from "./validation";

const OTP_TTL_MS = 10 * 60 * 1000;
const VERIFIED_TOKEN_TTL_MS = 30 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_OTP_ATTEMPTS = 5;

export function getDailyOtpLimit() {
  const configured = Number(process.env.OTP_DAILY_LIMIT || 50);
  return Number.isInteger(configured) && configured > 0 ? configured : 50;
}

function getDailyCounterId(now) {
  return `otp-daily-${now.toISOString().slice(0, 10)}`;
}

function normalizeEmail(rawEmail) {
  return typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
}

function hashOtp(otp, salt) {
  return crypto.createHmac("sha256", salt).update(otp).digest("hex");
}

async function reserveDailyOtpSlot(db, now, dailyLimit) {
  const counters = db.collection("counters");
  const counterId = getDailyCounterId(now);

  await counters.updateOne(
    { _id: counterId },
    { $setOnInsert: { count: 0, date: now.toISOString().slice(0, 10) } },
    { upsert: true }
  );

  const updated = await counters.findOneAndUpdate(
    { _id: counterId, count: { $lt: dailyLimit } },
    { $inc: { count: 1 } },
    { returnDocument: "after" }
  );

  if (!updated) {
    return {
      allowed: false,
      used: dailyLimit,
      remaining: 0,
    };
  }

  const used = Number(updated.count ?? 1);
  return {
    allowed: true,
    counterId,
    used,
    remaining: Math.max(0, dailyLimit - used),
  };
}

async function releaseDailyOtpSlot(db, counterId) {
  if (!counterId) return;
  const counters = db.collection("counters");
  await counters.updateOne(
    { _id: counterId, count: { $gt: 0 } },
    { $inc: { count: -1 } }
  );
}

export async function sendEmailOtp(rawEmail) {
  const email = normalizeEmail(rawEmail);
  const emailError = getEmailValidationError(email);
  if (emailError) {
    return {
      ok: false,
      status: 400,
      message: emailError,
      errors: { email: emailError },
    };
  }

  const { db, employees, verifications } = await getEmployeesCollection();
  const existingEmployee = await employees.findOne(
    { email },
    { projection: { _id: 1 } }
  );
  if (existingEmployee) {
    return {
      ok: false,
      status: 409,
      message: "An employee with this email address is already registered.",
      errors: { email: "This email address is already registered." },
    };
  }

  const now = new Date();
  const existingVerification = await verifications.findOne({ email });
  if (
    existingVerification &&
    existingVerification.expiresAt > now &&
    existingVerification.lastSentAt
  ) {
    const elapsedMs =
      now.getTime() - new Date(existingVerification.lastSentAt).getTime();
    if (elapsedMs < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil(
        (RESEND_COOLDOWN_MS - elapsedMs) / 1000
      );
      return {
        ok: false,
        status: 429,
        retryAfterSeconds,
        message: `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
      };
    }
  }

  const dailyLimit = getDailyOtpLimit();
  const quota = await reserveDailyOtpSlot(db, now, dailyLimit);
  if (!quota.allowed) {
    return {
      ok: false,
      status: 429,
      dailyLimit,
      dailyRemaining: 0,
      message: `Daily free limit of ${dailyLimit} OTP emails has been reached. Please try again tomorrow.`,
    };
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const otpSalt = crypto.randomBytes(16).toString("hex");
  const otpHash = hashOtp(otp, otpSalt);

  const sendResult = await sendOtpEmail({ toEmail: email, otp });
  if (!sendResult.ok) {
    await releaseDailyOtpSlot(db, quota.counterId);
    return {
      ok: false,
      status: sendResult.status,
      message: sendResult.message,
    };
  }

  await verifications.updateOne(
    { email },
    {
      $set: {
        email,
        otpSalt,
        otpHash,
        attempts: 0,
        verified: false,
        verificationToken: null,
        verifiedAt: null,
        lastSentAt: now,
        expiresAt: new Date(now.getTime() + OTP_TTL_MS),
      },
    },
    { upsert: true }
  );

  return {
    ok: true,
    status: 200,
    email,
    provider: sendResult.provider,
    cooldownSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
    expiresInMinutes: Math.ceil(OTP_TTL_MS / 60000),
    dailyLimit,
    dailyRemaining: quota.remaining,
    message: `Verification code sent to ${email}.`,
  };
}

export async function verifyEmailOtp(rawEmail, rawOtp) {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    return {
      ok: false,
      status: 400,
      message: "Enter a valid email address.",
    };
  }

  const otp =
    typeof rawOtp === "string" || typeof rawOtp === "number"
      ? String(rawOtp).trim()
      : "";
  if (!/^\d{6}$/.test(otp)) {
    return {
      ok: false,
      status: 400,
      message: "Enter the 6-digit numeric OTP sent to your email.",
    };
  }

  const { verifications } = await getEmployeesCollection();
  const doc = await verifications.findOne({ email });
  const now = new Date();

  if (!doc || !doc.expiresAt || new Date(doc.expiresAt) <= now) {
    return {
      ok: false,
      status: 400,
      message: "OTP has expired or was not requested. Please request a new code.",
    };
  }

  if (Number(doc.attempts || 0) >= MAX_OTP_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      message: "Too many incorrect OTP attempts. Please request a new code.",
    };
  }

  const expectedBuf = Buffer.from(doc.otpHash, "hex");
  const actualBuf = Buffer.from(hashOtp(otp, doc.otpSalt), "hex");
  const matches =
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf);

  if (!matches) {
    const nextAttempts = Number(doc.attempts || 0) + 1;
    await verifications.updateOne(
      { _id: doc._id },
      { $inc: { attempts: 1 } }
    );
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
    return {
      ok: false,
      status: 400,
      message:
        remaining > 0
          ? `Invalid OTP code. ${remaining} ${
              remaining === 1 ? "attempt" : "attempts"
            } remaining.`
          : "Invalid OTP code. Maximum attempts reached; please request a new code.",
    };
  }

  const verificationToken = crypto.randomBytes(32).toString("hex");
  await verifications.updateOne(
    { _id: doc._id },
    {
      $set: {
        verified: true,
        verificationToken,
        verifiedAt: now,
        expiresAt: new Date(now.getTime() + VERIFIED_TOKEN_TTL_MS),
      },
    }
  );

  return {
    ok: true,
    status: 200,
    email,
    verificationToken,
    message: "Email verified successfully.",
  };
}

export async function findValidEmailVerification(email, rawToken) {
  const normalizedEmail = normalizeEmail(email);
  const token = typeof rawToken === "string" ? rawToken.trim() : "";

  if (!normalizedEmail || !token) {
    return null;
  }

  const { verifications } = await getEmployeesCollection();
  return verifications.findOne({
    email: normalizedEmail,
    verified: true,
    verificationToken: token,
    expiresAt: { $gt: new Date() },
  });
}

export async function consumeEmailVerification(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return;
  const { verifications } = await getEmployeesCollection();
  await verifications.deleteOne({ email: normalizedEmail });
}

export async function sendLoginOtp(rawEmail) {
  const email = normalizeEmail(rawEmail);
  const emailError = getEmailValidationError(email);

  if (emailError) {
    return {
      ok: false,
      status: 400,
      error: emailError,
    };
  }

  const { db, employees, verifications } = await getEmployeesCollection();
  const employee = await employees.findOne({ email });

  if (!employee) {
    return {
      ok: false,
      status: 404,
      error: "No employee account found for this email. Please register first.",
    };
  }

  const key = `login:${email}`;
  const existing = await verifications.findOne({ email: key });
  const now = new Date();

  if (existing && existing.expiresAt > now && existing.lastSentAt) {
    const elapsedMs = now.getTime() - new Date(existing.lastSentAt).getTime();
    if (elapsedMs < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      return {
        ok: false,
        status: 429,
        error: `Please wait ${retryAfterSeconds}s before requesting another login OTP.`,
        retryAfterSeconds,
      };
    }
  }

  const dailyLimit = getDailyOtpLimit();
  const quota = await reserveDailyOtpSlot(db, now, dailyLimit);
  if (!quota.allowed) {
    return {
      ok: false,
      status: 429,
      error: `Daily OTP limit reached (${dailyLimit} emails/day). Please try again tomorrow.`,
    };
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const otpSalt = crypto.randomBytes(16).toString("hex");
  const otpHash = hashOtp(otp, otpSalt);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  const sendResult = await sendOtpEmail({ toEmail: email, otp });
  if (!sendResult.ok) {
    await releaseDailyOtpSlot(db, quota.counterId);
    return {
      ok: false,
      status: sendResult.status || 502,
      error: sendResult.message || "Failed to send login OTP email.",
    };
  }

  await verifications.updateOne(
    { email: key },
    {
      $set: {
        email: key,
        otpSalt,
        otpHash,
        verified: false,
        verificationToken: null,
        attempts: 0,
        lastSentAt: now,
        expiresAt,
        updatedAt: now,
      },
      $setOnInsert: {
        createdAt: now,
      },
    },
    { upsert: true }
  );

  return {
    ok: true,
    status: 200,
    email,
    expiresInMinutes: Math.round(OTP_TTL_MS / 60000),
    cooldownSeconds: Math.round(RESEND_COOLDOWN_MS / 1000),
    dailyLimit,
    dailyUsed: quota.used,
    dailyRemaining: quota.remaining,
    message: `Login OTP sent to ${email}.`,
  };
}

export async function verifyLoginOtp(rawEmail, rawOtp) {
  const email = normalizeEmail(rawEmail);
  const otp = typeof rawOtp === "string" ? rawOtp.trim() : "";

  const emailError = getEmailValidationError(email);
  if (emailError) {
    return { ok: false, status: 400, error: emailError };
  }

  if (!/^\d{6}$/.test(otp)) {
    return {
      ok: false,
      status: 400,
      error: "Please enter the 6-digit OTP sent to your email.",
    };
  }

  const key = `login:${email}`;
  const { employees, verifications } = await getEmployeesCollection();
  const record = await verifications.findOne({ email: key });

  if (!record || !record.otpHash || !record.otpSalt) {
    return {
      ok: false,
      status: 400,
      error: "No active login OTP found for this email. Please request a new OTP.",
    };
  }

  if (new Date(record.expiresAt).getTime() <= Date.now()) {
    return {
      ok: false,
      status: 400,
      error: "This login OTP has expired. Please request a new one.",
    };
  }

  if ((record.attempts ?? 0) >= MAX_OTP_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      error: "Too many invalid OTP attempts. Please request a new login OTP.",
    };
  }

  if (hashOtp(otp, record.otpSalt) !== record.otpHash) {
    const nextAttempts = (record.attempts ?? 0) + 1;
    await verifications.updateOne(
      { email: key },
      { $set: { attempts: nextAttempts, updatedAt: new Date() } }
    );
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
    return {
      ok: false,
      status: 400,
      error:
        remaining > 0
          ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Too many invalid OTP attempts. Please request a new login OTP.",
    };
  }

  const employee = await employees.findOne({ email });
  if (!employee) {
    return {
      ok: false,
      status: 404,
      error: "Employee account no longer exists.",
    };
  }

  await verifications.deleteOne({ email: key });

  return {
    ok: true,
    status: 200,
    employee: toPlainEmployee(employee),
    message: "Signed in successfully.",
  };
}

export async function sendPasswordResetOtp(rawEmail) {
  const email = normalizeEmail(rawEmail);
  const emailError = getEmailValidationError(email);

  if (emailError) {
    return {
      ok: false,
      status: 400,
      error: emailError,
    };
  }

  const { db, employees, verifications } = await getEmployeesCollection();
  const users = db.collection("users");
  const [employee, user] = await Promise.all([
    employees.findOne({ email }),
    users.findOne({ email }),
  ]);

  if (!employee && !user) {
    return {
      ok: false,
      status: 404,
      error: "No account found for this email address.",
    };
  }

  const key = `reset:${email}`;
  const existing = await verifications.findOne({ email: key });
  const now = new Date();

  if (existing && existing.expiresAt > now && existing.lastSentAt) {
    const elapsedMs = now.getTime() - new Date(existing.lastSentAt).getTime();
    if (elapsedMs < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      return {
        ok: false,
        status: 429,
        error: `Please wait ${retryAfterSeconds}s before requesting another reset OTP.`,
        retryAfterSeconds,
      };
    }
  }

  const dailyLimit = getDailyOtpLimit();
  const quota = await reserveDailyOtpSlot(db, now, dailyLimit);
  if (!quota.allowed) {
    return {
      ok: false,
      status: 429,
      error: `Daily OTP limit reached (${dailyLimit} emails/day). Please try again tomorrow.`,
    };
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const otpSalt = crypto.randomBytes(16).toString("hex");
  const otpHash = hashOtp(otp, otpSalt);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  const sendResult = await sendOtpEmail({ toEmail: email, otp });
  if (!sendResult.ok) {
    await releaseDailyOtpSlot(db, quota.counterId);
    return {
      ok: false,
      status: sendResult.status || 502,
      error: sendResult.message || "Failed to send password reset OTP email.",
    };
  }

  await verifications.updateOne(
    { email: key },
    {
      $set: {
        email: key,
        otpSalt,
        otpHash,
        verified: false,
        verificationToken: null,
        attempts: 0,
        lastSentAt: now,
        expiresAt,
        updatedAt: now,
      },
      $setOnInsert: {
        createdAt: now,
      },
    },
    { upsert: true }
  );

  return {
    ok: true,
    status: 200,
    email,
    expiresInMinutes: Math.round(OTP_TTL_MS / 60000),
    cooldownSeconds: Math.round(RESEND_COOLDOWN_MS / 1000),
    dailyLimit,
    dailyUsed: quota.used,
    dailyRemaining: quota.remaining,
    message: `Password reset OTP sent to ${email}.`,
  };
}

export async function resetPasswordWithOtp(
  rawEmail,
  rawOtp,
  newPassword,
  confirmPassword
) {
  const email = normalizeEmail(rawEmail);
  const otp = typeof rawOtp === "string" ? rawOtp.trim() : "";

  const emailError = getEmailValidationError(email);
  if (emailError) {
    return { ok: false, status: 400, error: emailError };
  }

  if (!/^\d{6}$/.test(otp)) {
    return {
      ok: false,
      status: 400,
      error: "Please enter the 6-digit OTP sent to your email.",
    };
  }

  if (
    typeof newPassword !== "string" ||
    newPassword.length < MIN_PASSWORD_LENGTH
  ) {
    return {
      ok: false,
      status: 400,
      error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    };
  }

  if (newPassword !== confirmPassword) {
    return {
      ok: false,
      status: 400,
      error: "Passwords do not match.",
    };
  }

  const key = `reset:${email}`;
  const { db, employees, verifications } = await getEmployeesCollection();
  const users = db.collection("users");
  const record = await verifications.findOne({ email: key });

  if (!record || !record.otpHash || !record.otpSalt) {
    return {
      ok: false,
      status: 400,
      error: "No active reset OTP found for this email. Please request one.",
    };
  }

  if (new Date(record.expiresAt).getTime() <= Date.now()) {
    return {
      ok: false,
      status: 400,
      error: "This reset OTP has expired. Please request a new one.",
    };
  }

  if ((record.attempts ?? 0) >= MAX_OTP_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      error: "Too many invalid OTP attempts. Please request a new reset OTP.",
    };
  }

  if (hashOtp(otp, record.otpSalt) !== record.otpHash) {
    const nextAttempts = (record.attempts ?? 0) + 1;
    await verifications.updateOne(
      { email: key },
      { $set: { attempts: nextAttempts, updatedAt: new Date() } }
    );
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
    return {
      ok: false,
      status: 400,
      error:
        remaining > 0
          ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Too many invalid OTP attempts. Please request a new reset OTP.",
    };
  }

  const nextPasswordHash = hashPassword(newPassword);
  const [empUpdate, userUpdate] = await Promise.all([
    employees.updateOne(
      { email },
      {
        $set: {
          passwordHash: nextPasswordHash,
          updatedAt: new Date(),
        },
      }
    ),
    users?.updateOne(
      { email },
      {
        $set: {
          passwordHash: nextPasswordHash,
          updatedAt: new Date(),
        },
      }
    ),
  ]);

  if (!empUpdate?.matchedCount && !userUpdate?.matchedCount) {
    return {
      ok: false,
      status: 404,
      error: "Account no longer exists.",
    };
  }

  await verifications.deleteOne({ email: key });

  return {
    ok: true,
    status: 200,
    message: "Password reset successfully. You can now sign in.",
  };
}
