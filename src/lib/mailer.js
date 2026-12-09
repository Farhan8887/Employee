import https from "node:https";
import { createRequire } from "node:module";
import path from "node:path";

const globalForMailer = globalThis;

function getNodemailer() {
  const requireFromProject = createRequire(
    /* turbopackIgnore: true */ path.join(process.cwd(), "package.json")
  );
  return requireFromProject("nodemailer");
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildOtpEmailContent({ toEmail, otp }) {
  const safeEmail = escapeHtml(toEmail);
  const safeOtp = escapeHtml(otp);

  return {
    subject: `${otp} is your StaffPortal email verification code`,
    text: [
      `Hello,`,
      ``,
      `Use the following 6-digit verification code to verify ${toEmail} on StaffPortal:`,
      ``,
      `  ${otp}`,
      ``,
      `This code expires in 10 minutes. If you did not request this code, you can ignore this email.`,
    ].join("\n"),
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
        <p style="margin: 0 0 8px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #4f46e5;">
          StaffPortal &middot; Email Verification
        </p>
        <h1 style="margin: 0 0 12px; font-size: 20px; font-weight: 700; color: #0f172a;">
          Verify your email address
        </h1>
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #475569;">
          Enter this 6-digit code to verify <strong>${safeEmail}</strong> before completing employee registration:
        </p>
        <div style="margin: 0 0 20px; padding: 16px; text-align: center; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px;">
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 28px; font-weight: 700; letter-spacing: 8px; color: #1e293b;">
            ${safeOtp}
          </span>
        </div>
        <p style="margin: 0; font-size: 12px; color: #64748b;">
          This verification code expires in 10 minutes. If you did not request it, you may safely ignore this email.
        </p>
      </div>
    `,
  };
}

function getSmtpConfig() {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.trim();
  if (gmailUser && gmailPass) {
    return {
      key: `gmail:${gmailUser}`,
      from:
        process.env.SMTP_FROM_EMAIL?.trim() ||
        `Employee Portal <${gmailUser}>`,
      transportOptions: {
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailPass.replace(/\s+/g, ""),
        },
        connectionTimeout: 20000,
        greetingTimeout: 15000,
        socketTimeout: 25000,
      },
    };
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure =
      process.env.SMTP_SECURE === "true" || port === 465;
    return {
      key: `smtp:${smtpHost}:${port}:${smtpUser}`,
      from:
        process.env.SMTP_FROM_EMAIL?.trim() ||
        `Employee Portal <${smtpUser}>`,
      transportOptions: {
        host: smtpHost,
        port,
        secure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        connectionTimeout: 20000,
        greetingTimeout: 15000,
        socketTimeout: 25000,
      },
    };
  }

  return null;
}

async function sendViaSmtp({ config, toEmail, content }) {
  const nodemailer = getNodemailer();
  if (
    !globalForMailer.__smtpTransporter ||
    globalForMailer.__smtpConfigKey !== config.key
  ) {
    globalForMailer.__smtpTransporter = nodemailer.createTransport(
      config.transportOptions
    );
    globalForMailer.__smtpConfigKey = config.key;
  }

  try {
    const info = await globalForMailer.__smtpTransporter.sendMail({
      from: config.from,
      to: toEmail,
      subject: content.subject,
      text: content.text,
      html: content.html,
    });
    return {
      ok: true,
      provider: "smtp",
      id: info?.messageId || null,
    };
  } catch (error) {
    console.error("SMTP send error:", error);
    return {
      ok: false,
      status: 502,
      message:
        error?.responseCode === 535
          ? "SMTP authentication failed. Check GMAIL_USER / GMAIL_APP_PASSWORD or SMTP credentials in .env.local."
          : "Unable to send verification email via SMTP. Check your SMTP settings and internet connection.",
    };
  }
}

function postJson(url, headers, bodyObj, timeoutMs = 25000) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(bodyObj);
    const parsed = new URL(url);

    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: "POST",
        timeout: timeoutMs,
        headers: {
          ...headers,
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const rawBody = Buffer.concat(chunks).toString("utf8");
          let json = null;
          try {
            json = rawBody ? JSON.parse(rawBody) : null;
          } catch {
            json = null;
          }
          resolve({
            status: res.statusCode || 500,
            ok: (res.statusCode || 500) >= 200 && (res.statusCode || 500) < 300,
            json,
            rawBody,
          });
        });
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error("Request to Resend API timed out."));
    });
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

async function sendViaResend({ toEmail, content }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 500,
      message:
        "No email provider configured. Set GMAIL_USER + GMAIL_APP_PASSWORD (for free sending to any email) or RESEND_API_KEY in .env.local.",
    };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Employee Portal <onboarding@resend.dev>";

  let response;
  try {
    response = await postJson(
      "https://api.resend.com/emails",
      {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      {
        from: fromEmail,
        to: [toEmail],
        subject: content.subject,
        text: content.text,
        html: content.html,
      }
    );
  } catch (error) {
    console.error("Resend network error:", error);
    return {
      ok: false,
      status: 502,
      message:
        "Could not reach Resend email service. Check your internet connection and try again.",
    };
  }

  if (!response.ok) {
    const rawMsg =
      response.json?.message || "Unable to send verification email via Resend.";
    const isTestingRestriction =
      response.status === 403 &&
      rawMsg.toLowerCase().includes("only send testing emails to your own email address");

    return {
      ok: false,
      status:
        response.status >= 400 && response.status < 500 ? response.status : 502,
      message: isTestingRestriction
        ? `${rawMsg} For free sending to any employee email without buying a domain, add GMAIL_USER and GMAIL_APP_PASSWORD to .env.local.`
        : rawMsg,
    };
  }

  return {
    ok: true,
    provider: "resend",
    id: response.json?.id || null,
  };
}

export async function sendOtpEmail({ toEmail, otp }) {
  const content = buildOtpEmailContent({ toEmail, otp });
  const smtpConfig = getSmtpConfig();

  if (smtpConfig) {
    return sendViaSmtp({ config: smtpConfig, toEmail, content });
  }

  return sendViaResend({ toEmail, content });
}

export async function sendRoleAssignmentEmail({
  toEmail,
  employeeName,
  employeeCode,
  department,
  jobTitle,
  employmentType,
  workMode,
  startDate,
  status,
}) {
  const safeName = escapeHtml(employeeName || "Employee");
  const safeCode = escapeHtml(employeeCode || "—");
  const safeDept = escapeHtml(department || "—");
  const safeRole = escapeHtml(jobTitle || "—");
  const safeType = escapeHtml(employmentType || "—");
  const safeMode = escapeHtml(workMode || "—");
  const safeDate = escapeHtml(startDate || "—");
  const safeStatus = escapeHtml(status || "Active");

  const content = {
    subject: `Your StaffPortal Role & Employment Details Have Been Assigned`,
    text: [
      `Hello ${employeeName || "Employee"},`,
      ``,
      `An administrator has assigned your role and employment details on StaffPortal:`,
      `- Employee Code: ${employeeCode || "—"}`,
      `- Department: ${department || "—"}`,
      `- Job Title / Role: ${jobTitle || "—"}`,
      `- Employment Type: ${employmentType || "—"}`,
      `- Work Mode: ${workMode || "—"}`,
      `- Joining Date: ${startDate || "—"}`,
      `- Status: ${status || "Active"}`,
      ``,
      `You can sign in to StaffPortal to view your updated profile.`,
    ].join("\n"),
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
        <p style="margin: 0 0 8px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #4f46e5;">
          StaffPortal &middot; Role Assignment
        </p>
        <h1 style="margin: 0 0 12px; font-size: 20px; font-weight: 700; color: #0f172a;">
          Welcome aboard, ${safeName}
        </h1>
        <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.5; color: #475569;">
          Your administrator has assigned your role and employment details:
        </p>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px;">
          <tr><td style="padding: 6px 0; color: #64748b;">Employee Code</td><td style="padding: 6px 0; font-weight: 600;">${safeCode}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Department</td><td style="padding: 6px 0; font-weight: 600;">${safeDept}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Job Title / Role</td><td style="padding: 6px 0; font-weight: 600;">${safeRole}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Employment Type</td><td style="padding: 6px 0; font-weight: 600;">${safeType}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Work Mode</td><td style="padding: 6px 0; font-weight: 600;">${safeMode}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Joining Date</td><td style="padding: 6px 0; font-weight: 600;">${safeDate}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Status</td><td style="padding: 6px 0; font-weight: 600;">${safeStatus}</td></tr>
        </table>
        <p style="margin: 0; font-size: 12px; color: #64748b;">
          Sign in to StaffPortal to view your dashboard and leave policy.
        </p>
      </div>
    `,
  };

  const smtpConfig = getSmtpConfig();
  if (smtpConfig) {
    return sendViaSmtp({ config: smtpConfig, toEmail, content });
  }
  return sendViaResend({ toEmail, content });
}
