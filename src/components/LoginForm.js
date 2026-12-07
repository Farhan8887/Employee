"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  MIN_PASSWORD_LENGTH,
  getEmailSuggestion,
  getEmailValidationError,
} from "@/lib/validation";
import PasswordInput from "./PasswordInput";
import { useToast } from "./ToastProvider";

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400";

export default function LoginForm({ initialView = "login" }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [view, setView] = useState(initialView); // "login" | "signup" | "forgot"
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Sign Up OTP verification state
  const [signupOtp, setSignupOtp] = useState("");
  const [signupOtpStatus, setSignupOtpStatus] = useState("idle"); // "idle" | "sending" | "sent" | "verifying" | "verified"
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [signupOtpCooldown, setSignupOtpCooldown] = useState(0);

  // Forgot password OTP state
  const [resetOtp, setResetOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [emailSuggestion, setEmailSuggestion] = useState(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (signupOtpCooldown <= 0) return;
    const timer = setTimeout(() => {
      setSignupOtpCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [signupOtpCooldown]);

  const normalizedEmail = email.trim().toLowerCase();
  const isSignupEmailVerified =
    signupOtpStatus === "verified" &&
    Boolean(verificationToken) &&
    Boolean(normalizedEmail) &&
    verifiedEmail === normalizedEmail;

  function resetSignupOtpState() {
    setSignupOtp("");
    setSignupOtpStatus("idle");
    setVerifiedEmail("");
    setVerificationToken("");
    setSignupOtpCooldown(0);
  }

  function handleEmailChange(e) {
    const next = e.target.value;
    setEmail(next);
    setEmailSuggestion(getEmailSuggestion(next));
    resetSignupOtpState();
    setError("");
  }

  function handleSwitchTab(nextView) {
    setView(nextView);
    setError("");
    setStatusMessage("");
  }

  function handleOpenForgot() {
    setView("forgot");
    setError("");
    setStatusMessage("");
  }

  function handleBackToLogin() {
    setView("login");
    setError("");
    setStatusMessage("");
    setResetOtp("");
    setNewPassword("");
    setConfirmNewPassword("");
  }

  async function handleSendSignupOtp() {
    setError("");
    setStatusMessage("");

    const emailError = getEmailValidationError(normalizedEmail);
    if (emailError) {
      setError(emailError);
      showToast({ type: "error", title: "Invalid Email", message: emailError });
      return;
    }

    setSignupOtpStatus("sending");
    try {
      const response = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setSignupOtpStatus("idle");
        if (typeof data.retryAfterSeconds === "number") {
          setSignupOtpCooldown(data.retryAfterSeconds);
        }
        const msg = data.message || data.error || "Unable to send OTP email.";
        setError(msg);
        showToast({ type: "error", message: msg });
        return;
      }

      const okMsg =
        data.message || `A 6-digit OTP has been sent to ${normalizedEmail}.`;
      setSignupOtpStatus("sent");
      setSignupOtp("");
      setVerifiedEmail("");
      setVerificationToken("");
      setSignupOtpCooldown(Number(data.cooldownSeconds || 30));
      setStatusMessage(okMsg);
      showToast({ type: "info", title: "OTP Sent", message: okMsg });
    } catch {
      setSignupOtpStatus("idle");
      const netMsg = "Network error while sending OTP. Please try again.";
      setError(netMsg);
      showToast({ type: "error", message: netMsg });
    }
  }

  async function handleVerifySignupOtp() {
    setError("");
    setStatusMessage("");

    const trimmedOtp = signupOtp.trim();
    if (!/^\d{6}$/.test(trimmedOtp)) {
      const msg = "Please enter the 6-digit OTP sent to your email.";
      setError(msg);
      showToast({ type: "error", message: msg });
      return;
    }

    setSignupOtpStatus("verifying");
    try {
      const response = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, otp: trimmedOtp }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setSignupOtpStatus("sent");
        const msg = data.message || data.error || "Invalid or expired OTP.";
        setError(msg);
        showToast({ type: "error", message: msg });
        return;
      }

      setSignupOtpStatus("verified");
      setVerifiedEmail(normalizedEmail);
      setVerificationToken(data.verificationToken || "");
      setStatusMessage("Email verified! You can now create your account.");
      showToast({
        type: "success",
        title: "Email Verified",
        message: "Email verified successfully.",
      });
    } catch {
      setSignupOtpStatus("sent");
      const netMsg = "Network error while verifying OTP. Please try again.";
      setError(netMsg);
      showToast({ type: "error", message: netMsg });
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError("");
    setStatusMessage("");

    const emailError = getEmailValidationError(email);
    if (emailError) {
      setError(emailError);
      showToast({ type: "error", title: "Invalid Email", message: emailError });
      return;
    }

    if (!password) {
      const msg = "Please enter your password.";
      setError(msg);
      showToast({ type: "error", title: "Password Required", message: msg });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await response.json();

      if (!response.ok) {
        const msg =
          data.error || data.message || "Incorrect email or password.";
        setError(msg);
        showToast({
          type: "error",
          title: "Sign In Failed",
          message: msg,
        });
        return;
      }

      if (data.needsRegistration) {
        showToast({
          type: "info",
          title: "Complete Registration",
          message: "Please fill out the Employee Registration form to continue.",
        });
        router.push("/register");
        router.refresh();
        return;
      }

      showToast({
        type: "success",
        title: "Login Successful",
        message: "Password verified! Opening your dashboard...",
      });
      router.push("/dashboard");
      router.refresh();
    } catch {
      const netMsg = "Network error while signing in. Please try again.";
      setError(netMsg);
      showToast({ type: "error", message: netMsg });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignupSubmit(e) {
    e.preventDefault();
    setError("");
    setStatusMessage("");

    if (fullName.trim().length < 2) {
      const msg = "Please enter your full name (at least 2 characters).";
      setError(msg);
      showToast({ type: "error", title: "Full Name Required", message: msg });
      return;
    }

    const emailError = getEmailValidationError(email);
    if (emailError) {
      setError(emailError);
      showToast({ type: "error", title: "Invalid Email", message: emailError });
      return;
    }

    if (!isSignupEmailVerified) {
      const msg = "Please verify your email address with the OTP before signing up.";
      setError(msg);
      showToast({ type: "error", title: "OTP Required", message: msg });
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      const msg = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
      setError(msg);
      showToast({ type: "error", title: "Weak Password", message: msg });
      return;
    }

    if (password !== confirmPassword) {
      const msg = "Passwords do not match.";
      setError(msg);
      showToast({ type: "error", title: "Password Mismatch", message: msg });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          confirmPassword,
          verificationToken,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        const msg = data.error || "Unable to create account.";
        setError(msg);
        showToast({ type: "error", title: "Sign Up Failed", message: msg });
        return;
      }

      const okMsg =
        data.message ||
        "Account created! Opening Employee Registration form...";
      showToast({
        type: "success",
        title: "Account Created",
        message: okMsg,
      });
      router.push("/register");
      router.refresh();
    } catch {
      const netMsg = "Network error while creating account. Please try again.";
      setError(netMsg);
      showToast({ type: "error", message: netMsg });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSendResetOtp() {
    setError("");
    setStatusMessage("");

    const emailError = getEmailValidationError(email);
    if (emailError) {
      setError(emailError);
      showToast({ type: "error", message: emailError });
      return;
    }

    setIsSendingOtp(true);
    try {
      const response = await fetch("/api/auth/forgot-password/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json();

      if (!response.ok) {
        if (typeof data.retryAfterSeconds === "number") {
          setResendCooldown(data.retryAfterSeconds);
        }
        const msg = data.error || "Unable to send password reset OTP.";
        setError(msg);
        showToast({ type: "error", message: msg });
        return;
      }

      const okMsg =
        data.message || `Password reset OTP sent to ${email.trim()}.`;
      setResetOtpSent(true);
      setResendCooldown(data.cooldownSeconds || 30);
      setStatusMessage(okMsg);
      showToast({ type: "info", title: "Reset OTP Sent", message: okMsg });
    } catch {
      const netMsg = "Network error while sending reset OTP. Please try again.";
      setError(netMsg);
      showToast({ type: "error", message: netMsg });
    } finally {
      setIsSendingOtp(false);
    }
  }

  async function handleResetSubmit(e) {
    e.preventDefault();
    setError("");
    setStatusMessage("");

    const emailError = getEmailValidationError(email);
    if (emailError) {
      setError(emailError);
      showToast({ type: "error", message: emailError });
      return;
    }

    if (!/^\d{6}$/.test(resetOtp.trim())) {
      const msg = "Please enter the 6-digit OTP sent to your email.";
      setError(msg);
      showToast({ type: "error", message: msg });
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      const msg = `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
      setError(msg);
      showToast({ type: "error", message: msg });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      const msg = "Passwords do not match.";
      setError(msg);
      showToast({ type: "error", message: msg });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/forgot-password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          otp: resetOtp.trim(),
          newPassword,
          confirmPassword: confirmNewPassword,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        const msg = data.error || "Unable to reset password.";
        setError(msg);
        showToast({ type: "error", message: msg });
        return;
      }

      const okMsg =
        data.message || "Password updated successfully. You can now sign in.";
      showToast({
        type: "success",
        title: "Password Updated",
        message: okMsg,
      });
      setPassword("");
      setResetOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      setResetOtpSent(false);
      setView("login");
      setStatusMessage(okMsg);
    } catch {
      const netMsg = "Network error while resetting password. Please try again.";
      setError(netMsg);
      showToast({ type: "error", message: netMsg });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      {view !== "forgot" && (
        <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => handleSwitchTab("login")}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
              view === "login"
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab("signup")}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
              view === "signup"
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Sign Up
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {statusMessage && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
          {statusMessage}
        </div>
      )}

      {view === "login" && (
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Work Email Address <span className="text-rose-500">*</span>
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@gmail.com"
              value={email}
              onChange={handleEmailChange}
              className={INPUT_CLASS}
            />
            {emailSuggestion && (
              <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                Did you mean{" "}
                <button
                  type="button"
                  onClick={() => {
                    setEmail(emailSuggestion.suggested);
                    setEmailSuggestion(null);
                  }}
                  className="font-semibold underline hover:text-amber-800 dark:hover:text-amber-300"
                >
                  {emailSuggestion.suggested}
                </button>
                ?
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Password <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleOpenForgot}
                className="text-xs font-semibold text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Forgot password?
              </button>
            </div>
            <PasswordInput
              id="login-password"
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              className={INPUT_CLASS}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {isSubmitting ? "Signing in..." : "Sign In"}
          </button>
        </form>
      )}

      {view === "signup" && (
        <form onSubmit={handleSignupSubmit} className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Account Status
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ${
                isSignupEmailVerified
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
              }`}
            >
              {isSignupEmailVerified ? "Active" : "Registered"}
            </span>
          </div>

          <div>
            <label
              htmlFor="signup-fullname"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="signup-fullname"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setError("");
              }}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Email Address <span className="text-rose-500">*</span>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@gmail.com"
                value={email}
                onChange={handleEmailChange}
                className={INPUT_CLASS}
              />
              {isSignupEmailVerified ? (
                <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300">
                  &#10003; Active
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleSendSignupOtp}
                  disabled={
                    signupOtpStatus === "sending" ||
                    signupOtpStatus === "verifying" ||
                    signupOtpCooldown > 0
                  }
                  className="shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-300"
                >
                  {signupOtpStatus === "sending"
                    ? "Sending..."
                    : signupOtpCooldown > 0
                      ? `Resend (${signupOtpCooldown}s)`
                      : signupOtpStatus === "sent"
                        ? "Resend OTP"
                        : "Send OTP"}
                </button>
              )}
            </div>
            {emailSuggestion && (
              <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                Did you mean{" "}
                <button
                  type="button"
                  onClick={() => {
                    setEmail(emailSuggestion.suggested);
                    setEmailSuggestion(null);
                    resetSignupOtpState();
                  }}
                  className="font-semibold underline hover:text-amber-800 dark:hover:text-amber-300"
                >
                  {emailSuggestion.suggested}
                </button>
                ?
              </p>
            )}

            {(signupOtpStatus === "sent" || signupOtpStatus === "verifying") && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  Enter the 6-digit OTP sent to{" "}
                  <span className="font-mono">{normalizedEmail}</span>
                </p>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    id="signup-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit OTP"
                    value={signupOtp}
                    onChange={(e) => {
                      setSignupOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                      setError("");
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tracking-[0.2em] text-slate-900 placeholder:tracking-normal dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleVerifySignupOtp}
                    disabled={signupOtpStatus === "verifying"}
                    className="shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-indigo-600 dark:hover:bg-indigo-700"
                  >
                    {signupOtpStatus === "verifying"
                      ? "Verifying..."
                      : "Verify OTP"}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Password <span className="text-rose-500">*</span>
            </label>
            <PasswordInput
              id="signup-password"
              name="password"
              autoComplete="new-password"
              placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="signup-confirm-password"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Confirm Password <span className="text-rose-500">*</span>
            </label>
            <PasswordInput
              id="signup-confirm-password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setError("");
              }}
              className={INPUT_CLASS}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {isSubmitting ? "Creating account..." : "Create Account & Continue"}
          </button>
        </form>
      )}

      {view === "forgot" && (
        <form onSubmit={handleResetSubmit} className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Reset Password
            </h2>
            <button
              type="button"
              onClick={handleBackToLogin}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              &larr; Back to Sign In
            </button>
          </div>

          <div>
            <label
              htmlFor="reset-email"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Registered Email <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@gmail.com"
                value={email}
                onChange={handleEmailChange}
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={handleSendResetOtp}
                disabled={isSendingOtp || resendCooldown > 0}
                className="shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                {isSendingOtp
                  ? "Sending..."
                  : resendCooldown > 0
                    ? `${resendCooldown}s`
                    : resetOtpSent
                      ? "Resend OTP"
                      : "Send OTP"}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="reset-otp"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              6-Digit Reset OTP <span className="text-rose-500">*</span>
            </label>
            <input
              id="reset-otp"
              name="otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              value={resetOtp}
              onChange={(e) => {
                setResetOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                setError("");
              }}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="reset-new-password"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              New Password <span className="text-rose-500">*</span>
            </label>
            <PasswordInput
              id="reset-new-password"
              name="newPassword"
              autoComplete="new-password"
              placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setError("");
              }}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="reset-confirm-password"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Confirm New Password <span className="text-rose-500">*</span>
            </label>
            <PasswordInput
              id="reset-confirm-password"
              name="confirmNewPassword"
              autoComplete="new-password"
              placeholder="Re-enter new password"
              value={confirmNewPassword}
              onChange={(e) => {
                setConfirmNewPassword(e.target.value);
                setError("");
              }}
              className={INPUT_CLASS}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {isSubmitting ? "Updating password..." : "Reset Password"}
          </button>
        </form>
      )}
    </div>
  );
}
