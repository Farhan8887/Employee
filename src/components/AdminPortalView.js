"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import DashboardShell from "./DashboardShell";
import PasswordInput from "./PasswordInput";
import { useToast } from "./ToastProvider";

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500";

const ADMIN_FALLBACK_PROFILE = {
  id: "admin",
  employeeCode: "ADMIN",
  firstName: "Staff",
  lastName: "Admin",
  email: "staffadmin@gmail.com",
  emailVerified: true,
  phone: "—",
  gender: "—",
  age: null,
  dateOfBirth: "",
  department: "Administration",
  jobTitle: "Organization Admin",
  employmentType: "Full-time",
  workMode: "Hybrid",
  status: "Active",
  startDate: "",
  address: "",
  city: "",
  country: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  bankName: "",
  bankAccountNumber: "",
  ifscCode: "",
  dependents: [],
};

export default function AdminPortalView({
  admin = null,
  initialEmployees = [],
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [employees, setEmployees] = useState(initialEmployees);
  const [deletingId, setDeletingId] = useState("");

  async function handleAdminLogin(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      const msg = "Please enter admin email and password.";
      setError(msg);
      showToast({ type: "error", message: msg });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await response.json();

      if (!response.ok) {
        const msg = data.error || "Invalid admin credentials.";
        setError(msg);
        showToast({ type: "error", title: "Admin Login Failed", message: msg });
        return;
      }

      showToast({
        type: "success",
        title: "Admin Portal",
        message: "Signed in with Full Organization Access.",
      });
      router.refresh();
    } catch {
      const msg = "Network error while signing in.";
      setError(msg);
      showToast({ type: "error", message: msg });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAdminLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    showToast({
      type: "info",
      title: "Signed Out",
      message: "Signed out of Admin Portal.",
    });
    router.refresh();
  }

  async function handleDeleteEmployee(id, name) {
    setDeletingId(id);
    try {
      const response = await fetch(`/api/employees/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        showToast({
          type: "error",
          message: "Unable to delete employee record.",
        });
        return;
      }
      setEmployees((prev) => prev.filter((emp) => emp.id !== id));
      showToast({
        type: "success",
        title: "Deleted",
        message: `Removed ${name} from directory.`,
      });
      router.refresh();
    } finally {
      setDeletingId("");
    }
  }

  if (!admin) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            &larr; Back to Employee Login
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              </svg>
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Admin Portal Login
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Full Organization Access
              </p>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Admin Email <span className="text-rose-500">*</span>
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                placeholder="staffadmin@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Password <span className="text-rose-500">*</span>
              </label>
              <PasswordInput
                id="admin-password"
                autoComplete="current-password"
                placeholder="Enter admin password"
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
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSubmitting ? "Signing in..." : "Sign In to Admin Portal"}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Default demo admin:{" "}
            <span className="font-mono">staffadmin@gmail.com</span> /{" "}
            <span className="font-mono">Admin@123</span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              </svg>
            </span>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-white">
                Admin Portal
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Full Organization Access &middot; {employees.length} employees
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/register"
              className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              + New Employee Form
            </Link>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Admin Sign Out
            </button>
          </div>
        </div>
      </div>

      <DashboardShell
        employee={employees[0] || ADMIN_FALLBACK_PROFILE}
        allEmployees={employees}
        isAdmin
        onDeleteEmployee={handleDeleteEmployee}
        deletingId={deletingId}
      />
    </div>
  );
}
