"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import CopyJwtButton from "./CopyJwtButton";
import {
  AttendanceShiftsModule,
  LeaveWfhModule,
  LmsComplianceModule,
  PayrollTaxModule,
  PerformanceOkrsModule,
  RewardsPulseModule,
  SupportDeskModule,
  TravelExpensesModule,
} from "./DashboardModules";
import { formatDateToDDMMYYYY } from "@/lib/validation";

const MENU_ITEMS = [
  { id: "overview", label: "Command Overview" },
  { id: "employees", label: "Employees & CRUD" },
  { id: "leave", label: "Leave & WFH" },
  { id: "attendance", label: "Attendance & Shifts" },
  { id: "payroll", label: "Payroll & Tax" },
  { id: "travel", label: "Travel & Expenses" },
  { id: "performance", label: "Performance & OKRs" },
  { id: "lms", label: "LMS & Compliance" },
  { id: "rewards", label: "Rewards & Pulse" },
  { id: "org", label: "Org Chart" },
  { id: "desk", label: "HR / IT / Finance Desk" },
];

function MenuIcon({ id }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: "h-4 w-4 shrink-0",
    "aria-hidden": true,
  };

  switch (id) {
    case "overview":
      return (
        <svg {...common}>
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="18" x2="20" y2="18" />
          <circle cx="8" cy="6" r="1.5" fill="currentColor" />
          <circle cx="15" cy="12" r="1.5" fill="currentColor" />
          <circle cx="10" cy="18" r="1.5" fill="currentColor" />
        </svg>
      );
    case "employees":
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "leave":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <path d="m10 14 4 4m0-4-4 4" />
        </svg>
      );
    case "attendance":
      return (
        <svg {...common}>
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      );
    case "payroll":
      return (
        <svg {...common}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M16 12h4" />
        </svg>
      );
    case "bank":
      return (
        <svg {...common}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <circle cx="8" cy="11" r="2" />
          <path d="M5 16c.5-1.5 1.8-2 3-2s2.5.5 3 2" />
          <line x1="14" y1="10" x2="19" y2="10" />
          <line x1="14" y1="14" x2="18" y2="14" />
        </svg>
      );
    case "travel":
      return (
        <svg {...common}>
          <path d="M4 3h16v18l-3-2-2 2-3-2-3 2-2-2-3 2V3Z" />
          <line x1="8" y1="8" x2="16" y2="8" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case "performance":
      return (
        <svg {...common}>
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 3 3 5-6" />
        </svg>
      );
    case "lms":
      return (
        <svg {...common}>
          <path d="M22 10 12 5 2 10l10 5 10-5Z" />
          <path d="M6 12v5c3 2 9 2 12 0v-5" />
        </svg>
      );
    case "rewards":
      return (
        <svg {...common}>
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
      );
    case "org":
      return (
        <svg {...common}>
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <rect x="3" y="17" width="5" height="4" rx="1" />
          <rect x="9.5" y="17" width="5" height="4" rx="1" />
          <rect x="16" y="17" width="5" height="4" rx="1" />
          <path d="M12 7v5M5.5 17v-5h13v5M12 12v5" />
        </svg>
      );
    case "desk":
    default:
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7Z" />
        </svg>
      );
  }
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {value || "—"}
      </span>
    </div>
  );
}

export default function DashboardShell({
  employee,
  allEmployees = [],
  jwtToken = "",
  isAdmin = false,
  onDeleteEmployee = null,
  deletingId = "",
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    let active = true;
    fetch("/api/notifications", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.notifications)) {
          setNotifications(data.notifications);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleDismissNotification(id) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  }

  const unreadNotifications = notifications.filter((n) => !n.read);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState(
    employee?.id || allEmployees[0]?.id || ""
  );

  const activeEmployee =
    allEmployees.find((emp) => emp.id === selectedId) || employee;
  const fullName = `${activeEmployee.firstName} ${activeEmployee.lastName}`.trim();

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allEmployees;
    return allEmployees.filter((emp) => {
      const name = `${emp.firstName} ${emp.lastName}`.toLowerCase();
      return (
        name.includes(q) ||
        (emp.email || "").toLowerCase().includes(q) ||
        (emp.employeeCode || "").toLowerCase().includes(q) ||
        (emp.department || "").toLowerCase().includes(q) ||
        (emp.jobTitle || "").toLowerCase().includes(q)
      );
    });
  }, [allEmployees, searchQuery]);

  const departments = useMemo(() => {
    const map = new Map();
    for (const emp of allEmployees) {
      const dept = emp.department || "Unassigned";
      if (!map.has(dept)) map.set(dept, []);
      map.get(dept).push(emp);
    }
    return Array.from(map.entries());
  }, [allEmployees]);

  const activeMenuItem =
    MENU_ITEMS.find((item) => item.id === activeTab) || MENU_ITEMS[0];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Dashboard Menu Bar */}
      <aside className="w-full rounded-3xl border border-slate-800 bg-[#0b1220] p-3.5 text-slate-200 shadow-lg">
        <div className="flex items-center justify-between lg:hidden">
          <p className="text-sm font-semibold text-white">
            {activeMenuItem.label}
          </p>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            {mobileMenuOpen ? "Close Menu" : "Menu"}
          </button>
        </div>

        <div
          className={`${
            mobileMenuOpen ? "mt-3 flex" : "hidden"
          } flex-col gap-3 lg:mt-0 lg:flex lg:flex-row lg:items-center lg:justify-between`}
        >
          <nav
            aria-label="Dashboard Menu"
            className="flex flex-wrap items-center gap-1.5"
          >
            {MENU_ITEMS.map((item) => {
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition sm:text-sm ${
                    isSelected
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <MenuIcon id={item.id} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="shrink-0 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs text-slate-400">
            <span className="font-semibold text-white">Scope:</span>{" "}
            {isAdmin
              ? `All Employees (${allEmployees.length} staff)`
              : `${fullName} (1 employee)`}
          </div>
        </div>
      </aside>

      {/* Main Dashboard Content */}
      <div className="min-w-0 flex-1 space-y-6">
        {activeTab === "overview" && (
          <>
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                      {activeEmployee.status || "Active"}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 font-mono text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {activeEmployee.employeeCode}
                    </span>
                  </div>

                  <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                    {fullName}
                  </h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {activeEmployee.jobTitle} &middot;{" "}
                    {activeEmployee.department} &middot; {activeEmployee.email}
                  </p>
                </div>
              </div>

              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Account Status
                  </p>
                  <p className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                    {activeEmployee.status || "Active"}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Employee Code
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
                    {activeEmployee.employeeCode}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Department
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {activeEmployee.department}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Work Arrangement
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {activeEmployee.workMode} &middot;{" "}
                    {activeEmployee.employmentType}
                  </p>
                </div>
              </div>

              {jwtToken ? (
                <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                        JWT Token
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        HS256 signed session token for your active session.
                      </p>
                    </div>
                    <CopyJwtButton token={jwtToken} />
                  </div>

                  <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs break-all whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-emerald-300">
                    {jwtToken}
                  </pre>
                </div>
              ) : null}

              {unreadNotifications.length > 0 ? (
                <div className="mt-4 space-y-2">
                  {unreadNotifications.slice(0, 3).map((n) => (
                    <div
                      key={n.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/40"
                    >
                      <div>
                        <p className="font-bold text-indigo-900 dark:text-indigo-200">
                          {n.title}
                        </p>
                        <p className="text-indigo-700 dark:text-indigo-300">
                          {n.message}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDismissNotification(n.id)}
                        className="rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"
                      >
                        Dismiss
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Personal Information
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <DetailRow label="Full Name" value={fullName} />
                  <DetailRow
                    label="Email Address"
                    value={`${activeEmployee.email}${activeEmployee.emailVerified ? " (Verified)" : ""}`}
                  />
                  <DetailRow label="Phone Number" value={activeEmployee.phone} />
                  <DetailRow label="Gender" value={activeEmployee.gender} />
                  <DetailRow
                    label="Age"
                    value={activeEmployee.age ? `${activeEmployee.age} years` : "—"}
                  />
                  <DetailRow
                    label="Date of Birth"
                    value={formatDateToDDMMYYYY(activeEmployee.dateOfBirth)}
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Role &amp; Employment Details
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <DetailRow
                    label="Employee Code"
                    value={activeEmployee.employeeCode}
                  />
                  <DetailRow
                    label="Department"
                    value={activeEmployee.department}
                  />
                  <DetailRow
                    label="Job Title"
                    value={activeEmployee.jobTitle}
                  />
                  <DetailRow
                    label="Employment Type"
                    value={activeEmployee.employmentType}
                  />
                  <DetailRow label="Work Mode" value={activeEmployee.workMode} />
                  <DetailRow
                    label="Start Date"
                    value={formatDateToDDMMYYYY(activeEmployee.startDate)}
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Address &amp; Emergency Contact
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <DetailRow
                    label="Street Address"
                    value={activeEmployee.address}
                  />
                  <DetailRow label="City" value={activeEmployee.city} />
                  <DetailRow label="Country" value={activeEmployee.country} />
                  <DetailRow
                    label="Emergency Contact Name"
                    value={activeEmployee.emergencyContactName}
                  />
                  <DetailRow
                    label="Emergency Contact Phone"
                    value={activeEmployee.emergencyContactPhone}
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Bank &amp; Dependents
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <DetailRow
                    label="Bank Name"
                    value={activeEmployee.bankName}
                  />
                  <DetailRow
                    label="Account Number"
                    value={activeEmployee.bankAccountNumber}
                  />
                  <DetailRow
                    label="IFSC / Routing Code"
                    value={activeEmployee.ifscCode}
                  />
                  {Array.isArray(activeEmployee.dependents) &&
                  activeEmployee.dependents.length > 0 ? (
                    activeEmployee.dependents.map((dep, idx) => (
                      <DetailRow
                        key={`${dep.name}-${idx}`}
                        label={`Dependent #${idx + 1}`}
                        value={
                          dep.relation
                            ? `${dep.name} (${dep.relation})`
                            : dep.name
                        }
                      />
                    ))
                  ) : (
                    <DetailRow
                      label="Dependents"
                      value={
                        activeEmployee.dependentName
                          ? activeEmployee.dependentRelation
                            ? `${activeEmployee.dependentName} (${activeEmployee.dependentRelation})`
                            : activeEmployee.dependentName
                          : "—"
                      }
                    />
                  )}
                </div>
              </section>
            </div>
          </>
        )}

        {activeTab === "employees" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Employees &amp; CRUD
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {allEmployees.length} total staff members in your organization.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, code, email..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 sm:w-72 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {isAdmin ? (
                  <Link
                    href="/register"
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    + Add Employee Form
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-3 pr-4">Code</th>
                    <th className="py-3 pr-4">Employee</th>
                    <th className="py-3 pr-4">Department</th>
                    <th className="py-3 pr-4">Mode</th>
                    <th className="py-3 pr-4">Status</th>
                    {isAdmin ? <th className="py-3 text-right">Actions</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredEmployees.map((emp) => {
                    const empName = `${emp.firstName} ${emp.lastName}`.trim();
                    return (
                      <tr key={emp.id}>
                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                          {emp.employeeCode}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {empName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {emp.email}
                          </p>
                        </td>
                        <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">
                          {emp.jobTitle} &middot; {emp.department}
                        </td>
                        <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">
                          {emp.workMode}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                            {emp.status || "Active"}
                          </span>
                        </td>
                        {isAdmin ? (
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedId(emp.id);
                                  setActiveTab("overview");
                                }}
                                className="rounded-lg border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-indigo-900/60 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                              >
                                View Form
                              </button>
                              {onDeleteEmployee ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onDeleteEmployee(emp.id, empName)
                                  }
                                  disabled={deletingId === emp.id}
                                  className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                >
                                  {deletingId === emp.id
                                    ? "Removing..."
                                    : "Delete"}
                                </button>
                              ) : null}
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "org" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Org Chart
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Organization breakdown across {departments.length} departments.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {departments.map(([dept, members]) => (
                <div
                  key={dept}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {dept}
                    </h2>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                      {members.length} staff
                    </span>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {members.map((m) => (
                      <li key={m.id} className="flex justify-between">
                        <span>
                          {m.firstName} {m.lastName}
                        </span>
                        <span className="text-slate-400">{m.jobTitle}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === "leave" && <LeaveWfhModule employee={activeEmployee} />}
        {activeTab === "attendance" && (
          <AttendanceShiftsModule employee={activeEmployee} />
        )}
        {activeTab === "payroll" && (
          <PayrollTaxModule employee={activeEmployee} />
        )}
        {activeTab === "travel" && (
          <TravelExpensesModule employee={activeEmployee} />
        )}
        {activeTab === "performance" && (
          <PerformanceOkrsModule employee={activeEmployee} />
        )}
        {activeTab === "lms" && <LmsComplianceModule />}
        {activeTab === "rewards" && (
          <RewardsPulseModule allEmployees={allEmployees} />
        )}
        {activeTab === "desk" && (
          <SupportDeskModule employee={activeEmployee} />
        )}
      </div>
    </div>
  );
}
