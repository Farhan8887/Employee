"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  DEPARTMENTS,
  EMPLOYMENT_TYPES,
  GENDERS,
  INITIAL_EMPLOYEE_FORM,
  MAX_EMPLOYEE_AGE,
  MIN_EMPLOYEE_AGE,
  MIN_PASSWORD_LENGTH,
  WORK_MODES,
  calculateAgeFromDob,
  getEmailSuggestion,
  getEmailValidationError,
  isValidEmail,
  validateEmployeeInput,
  validateSingleField,
} from "@/lib/validation";
import PasswordInput from "./PasswordInput";
import { useToast } from "./ToastProvider";

const INPUT_BASE_CLASS =
  "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500";

function getInputClass(hasError) {
  if (hasError) {
    return `${INPUT_BASE_CLASS} border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500`;
  }
  return `${INPUT_BASE_CLASS} border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-400`;
}

function FormField({
  id,
  label,
  required = false,
  error,
  hint,
  className = "",
  children,
}) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200"
      >
        <span>
          {label}
          {required ? (
            <span className="ml-1 text-rose-500" aria-hidden="true">
              *
            </span>
          ) : (
            <span className="ml-1.5 text-xs font-normal text-slate-400 dark:text-slate-500">
              Optional
            </span>
          )}
        </span>
      </label>
      {children}
      {hint && !error ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default function EmployeeRegistrationForm({ defaultStartDate }) {
  const router = useRouter();
  const { showToast } = useToast();
  const feedbackRef = useRef(null);
  const redirectTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const [formValues, setFormValues] = useState(() => ({
    ...INITIAL_EMPLOYEE_FORM,
    startDate: defaultStartDate || "",
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdEmployee, setCreatedEmployee] = useState(null);

  const [otpInput, setOtpInput] = useState("");
  const [otpStatus, setOtpStatus] = useState("idle");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [otpError, setOtpError] = useState("");
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setTimeout(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldownSeconds]);

  const normalizedEmail = formValues.email.trim().toLowerCase();
  const isEmailFormatValid = isValidEmail(normalizedEmail);
  const emailSuggestion = getEmailSuggestion(normalizedEmail);
  const isEmailVerified =
    otpStatus === "verified" &&
    Boolean(verificationToken) &&
    Boolean(normalizedEmail) &&
    verifiedEmail === normalizedEmail;

  function resetOtpState() {
    setOtpInput("");
    setOtpStatus("idle");
    setVerifiedEmail("");
    setVerificationToken("");
    setOtpMessage("");
    setOtpError("");
    setCooldownSeconds(0);
  }

  function handleFieldChange(event) {
    const { name, value } = event.target;
    const derivedAge =
      name === "dateOfBirth" && !formValues.age
        ? calculateAgeFromDob(value)
        : null;

    setFormValues((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "dateOfBirth" && !prev.age && derivedAge !== null
        ? { age: String(derivedAge) }
        : {}),
    }));

    if (name === "email") {
      resetOtpState();
      const suggestion = getEmailSuggestion(value);
      if (suggestion) {
        setFieldErrors((prev) => ({
          ...prev,
          email: `Invalid email domain. Did you mean ${suggestion}?`,
        }));
      }
    }

    if (
      (fieldErrors[name] && !(name === "email" && getEmailSuggestion(value))) ||
      (derivedAge !== null && fieldErrors.age)
    ) {
      const liveError = validateSingleField(name, value);
      setFieldErrors((prev) => {
        const next = { ...prev };
        if (liveError && (name === "email" || name === "phone" || name === "emergencyContactPhone")) {
          next[name] = liveError;
        } else {
          delete next[name];
        }
        if (derivedAge !== null) {
          delete next.age;
        }
        return next;
      });
    }
    if (serverError) {
      setServerError("");
    }
  }

  function handleFieldBlur(event) {
    const { name, value } = event.target;
    const errorMsg = validateSingleField(name, value);
    if (!errorMsg) return;

    setFieldErrors((prev) => ({
      ...prev,
      [name]: errorMsg,
    }));
  }

  function handleReset() {
    setFormValues({
      ...INITIAL_EMPLOYEE_FORM,
      startDate: defaultStartDate || "",
    });
    setFieldErrors({});
    setServerError("");
    resetOtpState();
  }

  async function handleSendOtp() {
    setOtpError("");
    setOtpMessage("");

    const emailError = getEmailValidationError(normalizedEmail);
    if (emailError) {
      setFieldErrors((prev) => ({
        ...prev,
        email: emailError,
      }));
      return;
    }

    setOtpStatus("sending");
    try {
      const response = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setOtpStatus("idle");
        setOtpError(result.message || "Unable to send OTP email.");
        if (result.retryAfterSeconds) {
          setCooldownSeconds(Number(result.retryAfterSeconds));
        }
        if (result.errors?.email) {
          setFieldErrors((prev) => ({ ...prev, email: result.errors.email }));
        }
        return;
      }

      setOtpStatus("sent");
      setOtpInput("");
      setVerifiedEmail("");
      setVerificationToken("");
      setCooldownSeconds(Number(result.cooldownSeconds || 30));
      const quotaNote =
        typeof result.dailyRemaining === "number" &&
        typeof result.dailyLimit === "number"
          ? ` (${result.dailyRemaining} of ${result.dailyLimit} daily OTPs remaining)`
          : "";
      setOtpMessage(
        `${
          result.message ||
          `Verification code sent to ${normalizedEmail}. Check your inbox.`
        }${quotaNote}`
      );
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.email;
        return next;
      });
    } catch {
      setOtpStatus("idle");
      setOtpError("Network error while sending OTP email. Please try again.");
    }
  }

  async function handleVerifyOtp() {
    setOtpError("");
    setOtpMessage("");

    const trimmedOtp = otpInput.trim();
    if (!/^\d{6}$/.test(trimmedOtp)) {
      setOtpError("Enter the 6-digit numeric OTP from your email.");
      return;
    }

    setOtpStatus("verifying");
    try {
      const response = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, otp: trimmedOtp }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setOtpStatus("sent");
        setOtpError(result.message || "Invalid or expired OTP.");
        return;
      }

      setOtpStatus("verified");
      setVerifiedEmail(normalizedEmail);
      setVerificationToken(result.verificationToken || "");
      setOtpMessage("Email address verified.");
      setOtpError("");
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.email;
        return next;
      });
    } catch {
      setOtpStatus("sent");
      setOtpError("Network error while verifying OTP. Please try again.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const clientCheck = validateEmployeeInput(formValues);
    const mergedErrors = { ...clientCheck.errors };

    if (!mergedErrors.email && !isEmailVerified) {
      mergedErrors.email =
        "Please verify your email address with the OTP before registering.";
    }

    if (Object.keys(mergedErrors).length > 0) {
      setFieldErrors(mergedErrors);
      setCreatedEmployee(null);
      setServerError("Please review the highlighted fields before submitting.");
      showToast({
        type: "error",
        message: "Please review the highlighted fields before submitting.",
      });
      feedbackRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formValues,
          verificationToken,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        const errMsg =
          result.message || "Unable to register employee. Please try again.";
        setFieldErrors(result.errors || {});
        setCreatedEmployee(null);
        setServerError(errMsg);
        showToast({ type: "error", message: errMsg });
        feedbackRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
        return;
      }

      const savedEmployee = result.employee;
      setCreatedEmployee(savedEmployee);
      setFieldErrors({});
      setServerError("");
      setFormValues((prev) => ({
        ...prev,
        status: "Active",
      }));
      showToast({
        type: "success",
        title: "Registered & Active",
        message: `${savedEmployee.firstName} ${savedEmployee.lastName} is now Active. Opening your dashboard...`,
      });
      resetOtpState();
      feedbackRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
      redirectTimerRef.current = setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1500);
    } catch {
      setCreatedEmployee(null);
      const netMsg =
        "Network error while saving to the database. Please try again.";
      setServerError(netMsg);
      showToast({ type: "error", message: netMsg });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-6">
        <div ref={feedbackRef}>
          {createdEmployee ? (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 shadow-xs dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-100"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-6 items-center rounded-full bg-emerald-600 px-2.5 font-mono text-xs font-semibold text-white">
                      {createdEmployee.employeeCode}
                    </span>
                    <span className="inline-flex h-6 items-center rounded-full bg-emerald-100 px-2.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                      {createdEmployee.status || "Active"}
                    </span>
                    <h2 className="text-sm font-semibold">
                      Registered! Employee Saved to Database
                    </h2>
                  </div>
                  <p className="mt-1.5 text-sm text-emerald-800 dark:text-emerald-200">
                    <strong>
                      {createdEmployee.firstName} {createdEmployee.lastName}
                    </strong>{" "}
                    ({createdEmployee.jobTitle} &middot;{" "}
                    {createdEmployee.department}) has been registered with email{" "}
                    <span className="font-mono text-xs">
                      {createdEmployee.email}
                    </span>
                    . Opening your dashboard...
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {serverError ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {serverError}
            </div>
          ) : null}
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Section 1: Personal Information */}
          <section className="space-y-4">
            <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                1. Personal Information
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Basic identity and contact details for the employee record.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="firstName"
                label="First Name"
                required
                error={fieldErrors.firstName}
              >
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  autoComplete="given-name"
                  placeholder="e.g. Priya"
                  value={formValues.firstName}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.firstName)}
                  aria-describedby={
                    fieldErrors.firstName ? "firstName-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.firstName))}
                />
              </FormField>

              <FormField
                id="lastName"
                label="Last Name"
                required
                error={fieldErrors.lastName}
              >
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  autoComplete="family-name"
                  placeholder="e.g. Sharma"
                  value={formValues.lastName}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.lastName)}
                  aria-describedby={
                    fieldErrors.lastName ? "lastName-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.lastName))}
                />
              </FormField>

              <FormField
                id="email"
                label="Email Address"
                required
                error={fieldErrors.email}
                className="sm:col-span-2"
              >
                <div className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="e.g. priya.sharma@company.com"
                        value={formValues.email}
                        onChange={handleFieldChange}
                        onBlur={handleFieldBlur}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={
                          fieldErrors.email ? "email-error" : "email-status"
                        }
                        className={getInputClass(Boolean(fieldErrors.email))}
                      />
                    </div>

                    {isEmailVerified ? (
                      <span className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300">
                        <span aria-hidden="true">&#10003;</span>
                        Email Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={
                          otpStatus === "sending" ||
                          otpStatus === "verifying" ||
                          cooldownSeconds > 0
                        }
                        className="inline-flex shrink-0 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
                      >
                        {otpStatus === "sending"
                          ? "Sending OTP..."
                          : cooldownSeconds > 0
                            ? `Resend OTP (${cooldownSeconds}s)`
                            : otpStatus === "sent"
                              ? "Resend OTP"
                              : "Send OTP"}
                      </button>
                    )}
                  </div>

                  {emailSuggestion ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-amber-700 dark:text-amber-300">
                        Did you mean{" "}
                        <strong className="font-mono">{emailSuggestion}</strong>?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setFormValues((prev) => ({
                            ...prev,
                            email: emailSuggestion,
                          }));
                          resetOtpState();
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next.email;
                            return next;
                          });
                        }}
                        className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-300"
                      >
                        Use {emailSuggestion}
                      </button>
                    </div>
                  ) : !fieldErrors.email && !isEmailVerified && normalizedEmail ? (
                    <p
                      id="email-status"
                      className={`text-xs font-medium ${
                        isEmailFormatValid
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {isEmailFormatValid
                        ? "✓ Valid email format — click Send OTP to verify."
                        : "Enter a valid email format (e.g. name@gmail.com)."}
                    </p>
                  ) : null}

                  {otpStatus === "sent" || otpStatus === "verifying" ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                        Enter the 6-digit OTP sent to{" "}
                        <span className="font-mono">{normalizedEmail}</span>
                      </p>
                      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          id="emailOtp"
                          name="emailOtp"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          placeholder="6-digit OTP"
                          value={otpInput}
                          onChange={(e) => {
                            setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                            if (otpError) setOtpError("");
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm tracking-[0.25em] text-slate-900 placeholder:tracking-normal placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:max-w-[200px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          disabled={otpStatus === "verifying"}
                          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-600 dark:hover:bg-indigo-700"
                        >
                          {otpStatus === "verifying"
                            ? "Verifying..."
                            : "Verify OTP"}
                        </button>
                      </div>
                      {otpMessage && !otpError ? (
                        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                          {otpMessage}
                        </p>
                      ) : null}
                      {otpError ? (
                        <p
                          role="alert"
                          className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400"
                        >
                          {otpError}
                        </p>
                      ) : null}
                    </div>
                  ) : otpError ? (
                    <p
                      role="alert"
                      className="text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      {otpError}
                    </p>
                  ) : null}
                </div>
              </FormField>

              <FormField
                id="phone"
                label="Phone Number"
                required
                error={fieldErrors.phone}
              >
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="e.g. +1 (555) 234-5678"
                  value={formValues.phone}
                  onChange={handleFieldChange}
                  onBlur={handleFieldBlur}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={
                    fieldErrors.phone ? "phone-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.phone))}
                />
              </FormField>

              <FormField
                id="dateOfBirth"
                label="Date of Birth"
                hint="Entering date of birth auto-fills age if empty"
                error={fieldErrors.dateOfBirth}
              >
                <input
                  id="dateOfBirth"
                  name="dateOfBirth"
                  type="date"
                  value={formValues.dateOfBirth}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.dateOfBirth)}
                  aria-describedby={
                    fieldErrors.dateOfBirth ? "dateOfBirth-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.dateOfBirth))}
                />
              </FormField>

              <FormField
                id="gender"
                label="Gender"
                required
                error={fieldErrors.gender}
              >
                <select
                  id="gender"
                  name="gender"
                  value={formValues.gender}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.gender)}
                  aria-describedby={
                    fieldErrors.gender ? "gender-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.gender))}
                >
                  <option value="">Select gender...</option>
                  {GENDERS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="age"
                label="Age"
                required
                hint={`Between ${MIN_EMPLOYEE_AGE} and ${MAX_EMPLOYEE_AGE} years`}
                error={fieldErrors.age}
              >
                <input
                  id="age"
                  name="age"
                  type="number"
                  min={MIN_EMPLOYEE_AGE}
                  max={MAX_EMPLOYEE_AGE}
                  step={1}
                  inputMode="numeric"
                  placeholder="e.g. 28"
                  value={formValues.age}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.age)}
                  aria-describedby={fieldErrors.age ? "age-error" : undefined}
                  className={getInputClass(Boolean(fieldErrors.age))}
                />
              </FormField>

              <FormField
                id="password"
                label="Account Password"
                required
                hint={`At least ${MIN_PASSWORD_LENGTH} characters (used for login)`}
                error={fieldErrors.password}
              >
                <PasswordInput
                  id="password"
                  name="password"
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={formValues.password}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password ? "password-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.password))}
                />
              </FormField>

              <FormField
                id="confirmPassword"
                label="Confirm Password"
                required
                error={fieldErrors.confirmPassword}
              >
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={formValues.confirmPassword}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword
                      ? "confirmPassword-error"
                      : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.confirmPassword))}
                />
              </FormField>
            </div>
          </section>

          {/* Section 2: Role & Employment Details */}
          <section className="space-y-4 pt-2">
            <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                2. Role &amp; Employment Details
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Department assignment, role title, and onboarding start date.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="employeeCode"
                label="Employee Code"
                hint="Leave blank to auto-generate (e.g. EMP-1001)"
                error={fieldErrors.employeeCode}
              >
                <input
                  id="employeeCode"
                  name="employeeCode"
                  type="text"
                  placeholder="Auto-generated if empty"
                  value={formValues.employeeCode}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.employeeCode)}
                  aria-describedby={
                    fieldErrors.employeeCode ? "employeeCode-error" : undefined
                  }
                  className={`${getInputClass(
                    Boolean(fieldErrors.employeeCode)
                  )} font-mono uppercase`}
                />
              </FormField>

              <FormField
                id="department"
                label="Department"
                required
                error={fieldErrors.department}
              >
                <select
                  id="department"
                  name="department"
                  value={formValues.department}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.department)}
                  aria-describedby={
                    fieldErrors.department ? "department-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.department))}
                >
                  <option value="">Select department...</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="jobTitle"
                label="Job Title"
                required
                error={fieldErrors.jobTitle}
              >
                <input
                  id="jobTitle"
                  name="jobTitle"
                  type="text"
                  placeholder="e.g. Software Engineer"
                  value={formValues.jobTitle}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.jobTitle)}
                  aria-describedby={
                    fieldErrors.jobTitle ? "jobTitle-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.jobTitle))}
                />
              </FormField>

              <FormField
                id="startDate"
                label="Start Date"
                required
                error={fieldErrors.startDate}
              >
                <input
                  id="startDate"
                  name="startDate"
                  type="date"
                  value={formValues.startDate}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.startDate)}
                  aria-describedby={
                    fieldErrors.startDate ? "startDate-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.startDate))}
                />
              </FormField>

              <FormField
                id="employmentType"
                label="Employment Type"
                required
                error={fieldErrors.employmentType}
              >
                <select
                  id="employmentType"
                  name="employmentType"
                  value={formValues.employmentType}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.employmentType)}
                  aria-describedby={
                    fieldErrors.employmentType
                      ? "employmentType-error"
                      : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.employmentType))}
                >
                  {EMPLOYMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="workMode"
                label="Work Mode"
                required
                error={fieldErrors.workMode}
              >
                <select
                  id="workMode"
                  name="workMode"
                  value={formValues.workMode}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.workMode)}
                  aria-describedby={
                    fieldErrors.workMode ? "workMode-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.workMode))}
                >
                  {WORK_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
          </section>

          {/* Section 3: Address & Emergency Contact */}
          <section className="space-y-4 pt-2">
            <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                3. Address &amp; Emergency Contact
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Optional residential address and emergency contact information.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="address"
                label="Street Address"
                error={fieldErrors.address}
                className="sm:col-span-2"
              >
                <input
                  id="address"
                  name="address"
                  type="text"
                  autoComplete="street-address"
                  placeholder="e.g. 420 Market Street, Suite 500"
                  value={formValues.address}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.address)}
                  aria-describedby={
                    fieldErrors.address ? "address-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.address))}
                />
              </FormField>

              <FormField id="city" label="City" error={fieldErrors.city}>
                <input
                  id="city"
                  name="city"
                  type="text"
                  autoComplete="address-level2"
                  placeholder="e.g. Austin"
                  value={formValues.city}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.city)}
                  aria-describedby={fieldErrors.city ? "city-error" : undefined}
                  className={getInputClass(Boolean(fieldErrors.city))}
                />
              </FormField>

              <FormField
                id="country"
                label="Country"
                error={fieldErrors.country}
              >
                <input
                  id="country"
                  name="country"
                  type="text"
                  autoComplete="country-name"
                  placeholder="e.g. United States"
                  value={formValues.country}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.country)}
                  aria-describedby={
                    fieldErrors.country ? "country-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.country))}
                />
              </FormField>

              <FormField
                id="emergencyContactName"
                label="Emergency Contact Name"
                error={fieldErrors.emergencyContactName}
              >
                <input
                  id="emergencyContactName"
                  name="emergencyContactName"
                  type="text"
                  placeholder="e.g. Rohan Sharma"
                  value={formValues.emergencyContactName}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.emergencyContactName)}
                  aria-describedby={
                    fieldErrors.emergencyContactName
                      ? "emergencyContactName-error"
                      : undefined
                  }
                  className={getInputClass(
                    Boolean(fieldErrors.emergencyContactName)
                  )}
                />
              </FormField>

              <FormField
                id="emergencyContactPhone"
                label="Emergency Contact Phone"
                error={fieldErrors.emergencyContactPhone}
              >
                <input
                  id="emergencyContactPhone"
                  name="emergencyContactPhone"
                  type="tel"
                  placeholder="e.g. +1 (555) 987-6543"
                  value={formValues.emergencyContactPhone}
                  onChange={handleFieldChange}
                  onBlur={handleFieldBlur}
                  aria-invalid={Boolean(fieldErrors.emergencyContactPhone)}
                  aria-describedby={
                    fieldErrors.emergencyContactPhone
                      ? "emergencyContactPhone-error"
                      : undefined
                  }
                  className={getInputClass(
                    Boolean(fieldErrors.emergencyContactPhone)
                  )}
                />
              </FormField>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={handleReset}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Clear Form
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  />
                  Saving to Database...
                </>
              ) : (
                "Register Employee"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
