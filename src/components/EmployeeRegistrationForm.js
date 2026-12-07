"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  DEPARTMENTS,
  DEPENDENT_RELATIONS,
  EMPLOYMENT_TYPES,
  GENDERS,
  INITIAL_EMPLOYEE_FORM,
  MAX_EMPLOYEE_AGE,
  MIN_EMPLOYEE_AGE,
  WORK_MODES,
  calculateAgeFromDob,
  formatDateToIso,
  getEmailSuggestion,
  getEmailValidationError,
  isValidEmail,
  validateEmployeeInput,
  validateSingleField,
} from "@/lib/validation";
import DateOfBirthInput from "./DateOfBirthInput";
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

export default function EmployeeRegistrationForm({
  defaultStartDate,
  initialEmail = "",
  initialFullName = "",
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const feedbackRef = useRef(null);
  const redirectTimerRef = useRef(null);

  const nameParts = initialFullName.trim().split(/\s+/).filter(Boolean);
  const defaultFirstName = nameParts[0] || "";
  const defaultLastName = nameParts.slice(1).join(" ");

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const [formValues, setFormValues] = useState(() => ({
    ...INITIAL_EMPLOYEE_FORM,
    firstName: defaultFirstName,
    lastName: defaultLastName,
    email: initialEmail,
    startDate: defaultStartDate || "",
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdEmployee, setCreatedEmployee] = useState(null);

  const normalizedEmail = formValues.email.trim().toLowerCase();
  const isEmailFormatValid = isValidEmail(normalizedEmail);
  const emailSuggestion = getEmailSuggestion(normalizedEmail);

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
      dependents: [{ name: "", relation: "" }],
      firstName: defaultFirstName,
      lastName: defaultLastName,
      email: initialEmail,
      startDate: defaultStartDate || "",
    });
    setFieldErrors({});
    setServerError("");
  }

  function handleDependentChange(index, field, value) {
    setFormValues((prev) => ({
      ...prev,
      dependents: prev.dependents.map((dep, idx) =>
        idx === index ? { ...dep, [field]: value } : dep
      ),
    }));
    if (fieldErrors.dependents) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.dependents;
        return next;
      });
    }
  }

  function handleAddDependent() {
    setFormValues((prev) => ({
      ...prev,
      dependents: [...prev.dependents, { name: "", relation: "" }],
    }));
  }

  function handleRemoveDependent(index) {
    setFormValues((prev) => {
      const next = prev.dependents.filter((_, idx) => idx !== index);
      return {
        ...prev,
        dependents: next.length > 0 ? next : [{ name: "", relation: "" }],
      };
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const clientCheck = validateEmployeeInput(formValues);
    const mergedErrors = { ...clientCheck.errors };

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
      const payload = {
        ...formValues,
        dateOfBirth:
          formatDateToIso(formValues.dateOfBirth) || formValues.dateOfBirth,
        startDate:
          formatDateToIso(formValues.startDate) || formValues.startDate,
      };
      const response = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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
                  ) : !fieldErrors.email && normalizedEmail ? (
                    <p
                      id="email-status"
                      className={`text-xs font-medium ${
                        isEmailFormatValid
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {isEmailFormatValid
                        ? "✓ Valid email format."
                        : "Enter a valid email format (e.g. name@gmail.com)."}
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
                hint="Format: DD/MM/YYYY — or pick from calendar (auto-fills age)"
                error={fieldErrors.dateOfBirth}
              >
                <DateOfBirthInput
                  id="dateOfBirth"
                  name="dateOfBirth"
                  value={formValues.dateOfBirth}
                  onValueChange={(nextDob) =>
                    handleFieldChange({
                      target: { name: "dateOfBirth", value: nextDob },
                    })
                  }
                  onBlur={handleFieldBlur}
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
                hint="Format: DD/MM/YYYY — or pick any date from calendar"
                error={fieldErrors.startDate}
              >
                <DateOfBirthInput
                  id="startDate"
                  name="startDate"
                  allowFuture
                  value={formValues.startDate}
                  onValueChange={(nextStartDate) =>
                    handleFieldChange({
                      target: { name: "startDate", value: nextStartDate },
                    })
                  }
                  onBlur={handleFieldBlur}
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

          {/* Section 4: Bank & Dependents */}
          <section className="space-y-4 pt-2">
            <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                4. Bank &amp; Dependents
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Optional salary bank account and dependent/nominee details.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="bankName"
                label="Bank Name"
                error={fieldErrors.bankName}
              >
                <input
                  id="bankName"
                  name="bankName"
                  type="text"
                  placeholder="e.g. HDFC Bank"
                  value={formValues.bankName}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.bankName)}
                  aria-describedby={
                    fieldErrors.bankName ? "bankName-error" : undefined
                  }
                  className={getInputClass(Boolean(fieldErrors.bankName))}
                />
              </FormField>

              <FormField
                id="bankAccountNumber"
                label="Bank Account Number"
                error={fieldErrors.bankAccountNumber}
              >
                <input
                  id="bankAccountNumber"
                  name="bankAccountNumber"
                  type="text"
                  placeholder="Enter account number"
                  value={formValues.bankAccountNumber}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.bankAccountNumber)}
                  aria-describedby={
                    fieldErrors.bankAccountNumber
                      ? "bankAccountNumber-error"
                      : undefined
                  }
                  className={getInputClass(
                    Boolean(fieldErrors.bankAccountNumber)
                  )}
                />
              </FormField>

              <FormField
                id="ifscCode"
                label="IFSC / Routing Code"
                error={fieldErrors.ifscCode}
                className="sm:col-span-2"
              >
                <input
                  id="ifscCode"
                  name="ifscCode"
                  type="text"
                  placeholder="e.g. HDFC0001234"
                  value={formValues.ifscCode}
                  onChange={handleFieldChange}
                  aria-invalid={Boolean(fieldErrors.ifscCode)}
                  aria-describedby={
                    fieldErrors.ifscCode ? "ifscCode-error" : undefined
                  }
                  className={`${getInputClass(Boolean(fieldErrors.ifscCode))} font-mono uppercase`}
                />
              </FormField>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Dependents / Nominees
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Attach one or more dependents for benefits and insurance.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddDependent}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-300"
                >
                  + Add Dependent
                </button>
              </div>

              {fieldErrors.dependents ? (
                <p
                  role="alert"
                  className="text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  {fieldErrors.dependents}
                </p>
              ) : null}

              <div className="space-y-3">
                {formValues.dependents.map((dep, index) => (
                  <div
                    key={index}
                    className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:grid-cols-[1fr_1fr_auto] sm:items-end dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <label
                        htmlFor={`dependent-name-${index}`}
                        className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                      >
                        Dependent #{index + 1} Full Name
                      </label>
                      <input
                        id={`dependent-name-${index}`}
                        type="text"
                        placeholder="e.g. Ayesha Khan"
                        value={dep.name}
                        onChange={(e) =>
                          handleDependentChange(index, "name", e.target.value)
                        }
                        className={getInputClass(false)}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`dependent-relation-${index}`}
                        className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                      >
                        Relationship
                      </label>
                      <select
                        id={`dependent-relation-${index}`}
                        value={dep.relation}
                        onChange={(e) =>
                          handleDependentChange(
                            index,
                            "relation",
                            e.target.value
                          )
                        }
                        className={getInputClass(false)}
                      >
                        <option value="">Select relationship...</option>
                        {DEPENDENT_RELATIONS.map((rel) => (
                          <option key={rel} value={rel}>
                            {rel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveDependent(index)}
                      className="rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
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
