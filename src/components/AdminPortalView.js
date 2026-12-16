"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import PasswordInput from "./PasswordInput";
import AdminLeaveManagement from "./AdminLeaveManagement";
import { useToast } from "./ToastProvider";
import {
  DEPARTMENTS,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  WORK_MODES,
  formatDateToDDMMYYYY,
} from "@/lib/validation";

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500";

const ADMIN_TABS = [
  { id: "overview", label: "Command Overview" },
  { id: "employees", label: "Employees & CRUD" },
  { id: "all_requests", label: "All Requests" },
  { id: "leaves", label: "Leave & WFH" },
  { id: "attendance", label: "Attendance & Shifts" },
  { id: "payroll", label: "Payroll & Tax" },
  { id: "bank", label: "Bank & Dependents" },
  { id: "expenses", label: "Travel & Expenses" },
  { id: "performance", label: "Performance & OKRs" },
  { id: "lms", label: "LMS & Compliance" },
  { id: "rewards", label: "Rewards & Pulse" },
  { id: "orgchart", label: "Org Chart" },
  { id: "helpdesk", label: "HR / IT / Finance Desk" },
];

function StatusBadge({ status }) {
  const s = (status || "Pending").toLowerCase();
  const cls =
    s === "approved" || s === "resolved" || s === "active" || s === "completed"
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
      : s === "rejected"
        ? "bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300"
        : s === "registered" || s === "policy passed" || s === "in progress"
          ? "bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300"
          : "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {status || "Pending"}
    </span>
  );
}

function KpiIcon({ kind }) {
  const props = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: "h-4 w-4",
    "aria-hidden": true,
  };

  switch (kind) {
    case "employees":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "leaves":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case "expenses":
      return (
        <svg {...props}>
          <path d="M4 3h16v18l-3-2-2 2-3-2-3 2-2-2-3 2V3Z" />
          <line x1="8" y1="8" x2="16" y2="8" />
          <line x1="8" y1="12" x2="14" y2="12" />
        </svg>
      );
    case "payroll":
      return (
        <svg {...props}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M16 12h4" />
        </svg>
      );
    case "okr":
      return (
        <svg {...props}>
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 3 3 5-6" />
        </svg>
      );
    case "lms":
      return (
        <svg {...props}>
          <path d="M22 10 12 5 2 10l10 5 10-5Z" />
          <path d="M6 12v5c3 2 9 2 12 0v-5" />
        </svg>
      );
    case "attendance":
      return (
        <svg {...props}>
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      );
    case "helpdesk":
    default:
      return (
        <svg {...props}>
          <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7Z" />
        </svg>
      );
  }
}

function AdminKpiCard({ title, value, subtitle, icon }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div>
        <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
          {title}
        </p>
        <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
          {value}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      </div>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
        <KpiIcon kind={icon} />
      </span>
    </div>
  );
}

export default function AdminPortalView({
  admin = null,
  initialEmployees = [],
  initialRegisteredUsers = [],
  initialRequests = [],
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("overview");
  const sliderRef = useRef(null);
  const [employeeSubTab, setEmployeeSubTab] = useState("forms"); // "forms" | "registered"
  const [leaveFilter, setLeaveFilter] = useState("All");
  const [leaveSubTab, setLeaveSubTab] = useState("requests"); // requests | config
  const [expenseFilter, setExpenseFilter] = useState("All");
  const [allRequestsFilter, setAllRequestsFilter] = useState("all");
  const [reqEmployeeFilter, setReqEmployeeFilter] = useState("");
  const [reqDeptFilter, setReqDeptFilter] = useState("");
  const [reqDateFilter, setReqDateFilter] = useState("");
  const [reqStatusFilter, setReqStatusFilter] = useState("all");
  const [reqSearch, setReqSearch] = useState("");
  const [reqSort, setReqSort] = useState("newest");
  const [reqPage, setReqPage] = useState(1);
  const [requestsError, setRequestsError] = useState("");
  const [selectedRequestIds, setSelectedRequestIds] = useState([]);
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkComment, setBulkComment] = useState("");
  const [isBulkSubmitting, setIsBulkSubmitting] = useState(false);
  const [detailRequest, setDetailRequest] = useState(null);
  const [detailComment, setDetailComment] = useState("");

  const [employees, setEmployees] = useState(initialEmployees);
  const [registeredUsers] = useState(initialRegisteredUsers);
  const [requests, setRequests] = useState(initialRequests);
  const [isRefreshingRequests, setIsRefreshingRequests] = useState(false);
  const [updatingRequestId, setUpdatingRequestId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [roleForm, setRoleForm] = useState({
    employeeCode: "",
    department: "",
    jobTitle: "",
    employmentType: "Full-time",
    workMode: "Onsite",
    startDate: "",
    status: "Active",
  });
  const [isSavingRole, setIsSavingRole] = useState(false);
  const [reopeningId, setReopeningId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [payrolls, setPayrolls] = useState([]);
  const [editingPayrollEmp, setEditingPayrollEmp] = useState(null);
  const [payrollForm, setPayrollForm] = useState({
    annualCtc: 1056000,
    basicPercent: 40,
    hraPercent: 20,
    pfMonthly: 1800,
    professionalTaxMonthly: 200,
    tdsMonthly: 4500,
    taxRegime: "New Regime",
  });
  const [isSavingPayroll, setIsSavingPayroll] = useState(false);

  function openPayrollEditor(emp) {
    const existing = payrolls.find(
      (p) => p.employeeEmail === (emp.email || "").trim().toLowerCase()
    );
    setEditingPayrollEmp(emp);
    setPayrollForm({
      annualCtc: existing?.annualCtc ?? 1056000,
      basicPercent: existing?.basicPercent ?? 40,
      hraPercent: existing?.hraPercent ?? 20,
      pfMonthly: existing?.pfMonthly ?? 1800,
      professionalTaxMonthly: existing?.professionalTaxMonthly ?? 200,
      tdsMonthly: existing?.tdsMonthly ?? 4500,
      taxRegime: existing?.taxRegime || "New Regime",
    });
  }

  async function handleSavePayroll(e) {
    e.preventDefault();
    if (!editingPayrollEmp) return;
    setIsSavingPayroll(true);
    try {
      const res = await fetch("/api/payroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payrollForm,
          employeeEmail: editingPayrollEmp.email,
          employeeId: editingPayrollEmp.id,
          employeeCode: editingPayrollEmp.employeeCode,
          employeeName:
            `${editingPayrollEmp.firstName} ${editingPayrollEmp.lastName}`.trim(),
          department: editingPayrollEmp.department,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          type: "error",
          message: data?.message || "Unable to save payroll settings.",
        });
        return;
      }
      setPayrolls((prev) => {
        const filtered = prev.filter(
          (p) => p.employeeEmail !== data.payroll.employeeEmail
        );
        return [data.payroll, ...filtered];
      });
      setEditingPayrollEmp(null);
      showToast({
        type: "success",
        message: `Payroll & tax saved for ${editingPayrollEmp.firstName} ${editingPayrollEmp.lastName}.`,
      });
    } catch {
      showToast({
        type: "error",
        message: "Network error while saving payroll.",
      });
    } finally {
      setIsSavingPayroll(false);
    }
  }

  async function handleReopenEmployeeForm(emp) {
    setReopeningId(emp.id);
    try {
      const res = await fetch(`/api/employees/${encodeURIComponent(emp.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reopenForm: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          type: "error",
          message: data?.message || "Unable to reopen employee form.",
        });
        return;
      }
      setEmployees((prev) =>
        prev.map((item) => (item.id === emp.id ? data.employee : item))
      );
      if (selectedEmployee?.id === emp.id) {
        setSelectedEmployee(data.employee);
        setRoleForm((prev) => ({ ...prev, status: data.employee.status }));
      }
      showToast({
        type: "success",
        message: `${emp.firstName} ${emp.lastName}'s form reopened and employee notified.`,
      });
    } catch {
      showToast({
        type: "error",
        message: "Network error while reopening form.",
      });
    } finally {
      setReopeningId("");
    }
  }

  function openEmployeeForm(emp) {
    setSelectedEmployee(emp);
    setRoleForm({
      employeeCode: emp.employeeCode || "",
      department: emp.department || "Pending Assignment",
      jobTitle: emp.jobTitle || "",
      employmentType: emp.employmentType || "Full-time",
      workMode: emp.workMode || "Onsite",
      startDate: formatDateToDDMMYYYY(emp.startDate) || "",
      status: emp.status || "Active",
    });
  }

  async function handleSaveRoleDetails(e) {
    e.preventDefault();
    if (!selectedEmployee) return;
    setIsSavingRole(true);
    try {
      const res = await fetch(
        `/api/employees/${encodeURIComponent(selectedEmployee.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(roleForm),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast({
          type: "error",
          message: data?.message || "Unable to save role details.",
        });
        return;
      }
      setEmployees((prev) =>
        prev.map((emp) =>
          emp.id === selectedEmployee.id ? data.employee : emp
        )
      );
      setSelectedEmployee(data.employee);
      showToast({
        type: "success",
        message: "Role & employment details saved.",
      });
    } catch {
      showToast({
        type: "error",
        message: "Network error while saving role details.",
      });
    } finally {
      setIsSavingRole(false);
    }
  }

  useEffect(() => {
    if (!admin) return;
    let active = true;
    fetch("/api/payroll", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.payrolls)) {
          setPayrolls(data.payrolls);
        }
      })
      .catch(() => {});
    fetch("/api/requests", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.requests)) {
          setRequests(data.requests);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [admin, activeTab]);

  const employeeEmailSet = useMemo(() => {
    return new Set(
      employees.map((e) => (e.email || "").trim().toLowerCase()).filter(Boolean)
    );
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((emp) => {
      const name = `${emp.firstName} ${emp.lastName}`.toLowerCase();
      return (
        name.includes(q) ||
        (emp.email || "").toLowerCase().includes(q) ||
        (emp.employeeCode || "").toLowerCase().includes(q) ||
        (emp.department || "").toLowerCase().includes(q) ||
        (emp.jobTitle || "").toLowerCase().includes(q)
      );
    });
  }, [employees, searchQuery]);

  const filteredRegisteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return registeredUsers;
    return registeredUsers.filter((u) => {
      return (
        (u.fullName || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.status || "").toLowerCase().includes(q)
      );
    });
  }, [registeredUsers, searchQuery]);

  const leaveRequests = useMemo(
    () => requests.filter((r) => r.category === "leave"),
    [requests]
  );
  const filteredLeaveRequests = useMemo(() => {
    if (leaveFilter === "All") return leaveRequests;
    if (leaveFilter === "Leave") {
      return leaveRequests.filter(
        (r) =>
          r.requestType !== "Work From Home" && r.requestType !== "Comp-Off"
      );
    }
    return leaveRequests.filter((r) => r.requestType === leaveFilter);
  }, [leaveRequests, leaveFilter]);

  const regularizations = useMemo(
    () => requests.filter((r) => r.category === "attendance"),
    [requests]
  );

  const expenseTravelItems = useMemo(
    () =>
      requests.filter(
        (r) => r.category === "expense" || r.category === "travel"
      ),
    [requests]
  );
  const filteredExpenseTravelItems = useMemo(() => {
    if (expenseFilter === "All") return expenseTravelItems;
    if (expenseFilter === "Expense Claims") {
      return expenseTravelItems.filter((r) => r.category === "expense");
    }
    return expenseTravelItems.filter((r) => r.category === "travel");
  }, [expenseTravelItems, expenseFilter]);

  const tickets = useMemo(
    () => requests.filter((r) => r.category === "helpdesk"),
    [requests]
  );

  const filteredAllRequests = useMemo(() => {
    const q = reqSearch.trim().toLowerCase();
    const list = requests.filter((r) => {
      if (allRequestsFilter !== "all" && r.category !== allRequestsFilter) {
        return false;
      }
      if (reqEmployeeFilter && r.employeeEmail !== reqEmployeeFilter) {
        return false;
      }
      if (reqDeptFilter && (r.department || "") !== reqDeptFilter) {
        return false;
      }
      if (reqStatusFilter !== "all" && r.status !== reqStatusFilter) {
        return false;
      }
      if (reqDateFilter) {
        const created = r.createdAt ? r.createdAt.slice(0, 10) : "";
        if (created !== reqDateFilter) return false;
      }
      if (q) {
        const hay = `${r.employeeName} ${r.employeeCode} ${r.employeeEmail} ${r.department} ${r.requestType} ${r.title} ${r.reason}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (reqSort === "oldest") {
      sorted.sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""));
    } else if (reqSort === "employee") {
      sorted.sort((a, b) =>
        (a.employeeName || "").localeCompare(b.employeeName || "")
      );
    } else if (reqSort === "status") {
      sorted.sort((a, b) => (a.status || "").localeCompare(b.status || ""));
    } else {
      sorted.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    }
    return sorted;
  }, [
    requests,
    allRequestsFilter,
    reqEmployeeFilter,
    reqDeptFilter,
    reqStatusFilter,
    reqDateFilter,
    reqSearch,
    reqSort,
  ]);

  const REQ_PAGE_SIZE = 8;
  const reqTotalPages = Math.max(
    1,
    Math.ceil(filteredAllRequests.length / REQ_PAGE_SIZE)
  );
  const safeReqPage = Math.min(reqPage, reqTotalPages);
  const paginatedRequests = useMemo(() => {
    const start = (safeReqPage - 1) * REQ_PAGE_SIZE;
    return filteredAllRequests.slice(start, start + REQ_PAGE_SIZE);
  }, [filteredAllRequests, safeReqPage]);

  const eligibleBulkIds = useMemo(() => {
    return paginatedRequests
      .filter(
        (r) =>
          r.category !== "helpdesk" &&
          (r.status === "Pending" ||
            r.status === "Pending Approval" ||
            r.status === "Policy Passed")
      )
      .map((r) => r.id);
  }, [paginatedRequests]);

  const pendingLeavesCount = leaveRequests.filter(
    (l) => l.status === "Pending"
  ).length;
  const pendingExpenseCount = expenseTravelItems.filter(
    (e) => e.status === "Pending" || e.status === "Pending Approval"
  ).length;
  const pendingRegCount = regularizations.filter(
    (r) => r.status === "Pending"
  ).length;
  const openTicketsCount = tickets.filter((t) => t.status === "Open").length;
  const totalPendingRequestsCount =
    pendingLeavesCount +
    pendingExpenseCount +
    pendingRegCount +
    openTicketsCount;
  const linkedAccountsCount =
    employees.filter((e) => Boolean(e.bankAccountNumber)).length ||
    employees.length;

  async function refreshRequests() {
    setIsRefreshingRequests(true);
    setRequestsError("");
    try {
      const res = await fetch("/api/requests", { cache: "no-store" });
      if (!res.ok) {
        setRequestsError("Failed to load employee requests from server.");
        return;
      }
      const data = await res.json();
      if (Array.isArray(data?.requests)) {
        setRequests(data.requests);
      }
    } catch {
      setRequestsError("Network error while loading requests.");
    } finally {
      setIsRefreshingRequests(false);
    }
  }

  async function handleUpdateRequestStatus(id, nextStatus, adminNote) {
    setUpdatingRequestId(id);
    try {
      const res = await fetch(`/api/requests/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          ...(typeof adminNote === "string" ? { adminNote } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          type: "error",
          message: data?.message || "Unable to update request status.",
        });
        return;
      }
      setRequests((prev) =>
        prev.map((item) => (item.id === id ? data.request : item))
      );
      if (detailRequest?.id === id) {
        setDetailRequest(data.request);
      }
      showToast({
        type: nextStatus === "Rejected" ? "info" : "success",
        message: `Request marked as ${nextStatus}. Employee notified.`,
      });
    } catch {
      showToast({
        type: "error",
        message: "Network error while updating request.",
      });
    } finally {
      setUpdatingRequestId("");
    }
  }

  async function handleBulkApprove() {
    if (selectedRequestIds.length === 0) return;
    setIsBulkSubmitting(true);
    try {
      const res = await fetch("/api/requests/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: selectedRequestIds,
          status: "Approved",
          adminNote: bulkComment.trim() || "Bulk approved by Admin",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          type: "error",
          message: data?.message || "Bulk approval failed.",
        });
        return;
      }
      const updatedMap = new Map(
        (data.requests || []).map((r) => [r.id, r])
      );
      setRequests((prev) =>
        prev.map((item) => updatedMap.get(item.id) || item)
      );
      setSelectedRequestIds([]);
      setBulkConfirmOpen(false);
      setBulkComment("");
      showToast({
        type: "success",
        message: `${data.updatedCount} request(s) approved & employees notified.`,
      });
    } catch {
      showToast({
        type: "error",
        message: "Network error during bulk approval.",
      });
    } finally {
      setIsBulkSubmitting(false);
    }
  }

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
      window.location.assign("/admin");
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
      if (selectedEmployee?.id === id) {
        setSelectedEmployee(null);
      }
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

  function slideTabs(direction) {
    if (!sliderRef.current) return;
    sliderRef.current.scrollBy({
      left: direction * 260,
      behavior: "smooth",
    });
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Admin Console Sliding Menu */}
      <header className="w-full rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-1 text-[10px] font-bold tracking-wider text-emerald-700 uppercase dark:bg-emerald-950/60 dark:text-emerald-300">
              ADMIN CONSOLE
            </span>
            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {admin.email}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              &larr; Back to Employee View
            </Link>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/50"
            >
              Admin Logout
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => slideTabs(-1)}
            aria-label="Slide menu left"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
          >
            &lsaquo;
          </button>

          <nav
            ref={sliderRef}
            aria-label="Admin Console"
            className="flex flex-1 items-center gap-1.5 overflow-x-auto scroll-smooth py-1"
          >
            {ADMIN_TABS.map((tab) => {
              const active = activeTab === tab.id;
              const badgeCount =
                tab.id === "all_requests"
                  ? totalPendingRequestsCount
                  : tab.id === "leaves"
                    ? pendingLeavesCount
                    : tab.id === "attendance"
                      ? pendingRegCount
                      : tab.id === "expenses"
                        ? pendingExpenseCount
                        : tab.id === "helpdesk"
                          ? openTicketsCount
                          : 0;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition sm:text-sm ${
                    active
                      ? "bg-gradient-to-r from-indigo-600 to-blue-500 text-white shadow-sm"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>
                  {badgeCount > 0 ? (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                      }`}
                    >
                      {badgeCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => slideTabs(1)}
            aria-label="Slide menu right"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
          >
            &rsaquo;
          </button>
        </div>
      </header>

      {/* Right Main Admin Content */}
      <div className="min-w-0 flex-1 space-y-6">
        {activeTab === "overview" && (
          <>
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-1 text-[10px] font-bold tracking-wider text-emerald-700 uppercase dark:bg-emerald-950/60 dark:text-emerald-300">
                ADMIN DASHBOARD
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Organization &amp; Employee Administration
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Manage staff directory, approve leave/regularization requests,
                review expense claims, and resolve helpdesk tickets.
              </p>
            </section>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <AdminKpiCard
                title="TOTAL EMPLOYEES"
                value={employees.length}
                subtitle={`${registeredUsers.length} registered accounts`}
                icon="employees"
              />
              <AdminKpiCard
                title="PENDING LEAVES"
                value={pendingLeavesCount}
                subtitle={`${leaveRequests.length} total leave/WFH/comp-off`}
                icon="leaves"
              />
              <AdminKpiCard
                title="EXPENSE & TRAVEL"
                value={expenseTravelItems.length}
                subtitle={`${pendingExpenseCount} pending approval`}
                icon="expenses"
              />
              <AdminKpiCard
                title="MONTHLY PAYROLL POOL"
                value={`₹${employees.length * 88}k`}
                subtitle={`${linkedAccountsCount} payout accounts linked`}
                icon="payroll"
              />
              <AdminKpiCard
                title="OKR ATTAINMENT"
                value="74%"
                subtitle="3 employee goals tracked"
                icon="okr"
              />
              <AdminKpiCard
                title="LMS COMPLIANCE"
                value="50%"
                subtitle="3 learning updates"
                icon="lms"
              />
              <AdminKpiCard
                title="REGULARIZATIONS"
                value={pendingRegCount}
                subtitle={`${regularizations.length} attendance requests`}
                icon="attendance"
              />
              <AdminKpiCard
                title="OPEN HELPDESK TICKETS"
                value={openTicketsCount}
                subtitle={`${tickets.length} total HR/IT/Finance`}
                icon="helpdesk"
              />
            </div>

            {/* Admin-Perspective Operational Details */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Pending Approvals Queue */}
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      All Employee Requests ({requests.length})
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Leave, WFH, Comp-Off, Travel, Expense Claims,
                      Regularizations &amp; Helpdesk Messages
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("all_requests")}
                    className="rounded-lg border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-indigo-900/60 dark:text-indigo-400"
                  >
                    Open Full Queue &rarr;
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[
                    { id: "all", label: `All (${requests.length})` },
                    { id: "leave", label: "Leave / WFH / Comp-Off" },
                    { id: "travel", label: "Travel" },
                    { id: "expense", label: "Expenses" },
                    { id: "attendance", label: "Regularizations" },
                    { id: "helpdesk", label: "Helpdesk / Messages" },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setAllRequestsFilter(pill.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        allRequestsFilter === pill.id
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <div className="mt-4 max-h-96 space-y-2.5 overflow-y-auto pr-1">
                  {requests
                    .filter(
                      (r) =>
                        allRequestsFilter === "all" ||
                        r.category === allRequestsFilter
                    )
                    .map((item) => {
                      const isHelpdesk = item.category === "helpdesk";
                      const isPending =
                        item.status === "Pending" ||
                        item.status === "Pending Approval" ||
                        item.status === "Open" ||
                        item.status === "Policy Passed";
                      const busy = updatingRequestId === item.id;
                      return (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 dark:text-white">
                              {item.employeeName} &middot; {item.requestType}
                              {item.amount ? ` (₹${item.amount})` : ""}
                            </p>
                            <p className="truncate text-slate-500 dark:text-slate-400">
                              {item.title}
                              {item.dateRange ? ` · ${item.dateRange}` : ""}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={item.status} />
                            <button
                              type="button"
                              onClick={() => {
                                setDetailRequest(item);
                                setDetailComment(item.adminNote || "");
                              }}
                              className="rounded-lg border border-indigo-200 px-2 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-indigo-900/60 dark:text-indigo-400"
                            >
                              Review
                            </button>
                            {isPending ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleUpdateRequestStatus(
                                      item.id,
                                      isHelpdesk ? "Resolved" : "Approved"
                                    )
                                  }
                                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                >
                                  {isHelpdesk ? "Resolve" : "Approve"}
                                </button>
                                {!isHelpdesk && (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      handleUpdateRequestStatus(
                                        item.id,
                                        "Rejected"
                                      )
                                    }
                                    className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/60 dark:text-rose-400"
                                  >
                                    Reject
                                  </button>
                                )}
                              </>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}

                  {requests.filter(
                    (r) =>
                      allRequestsFilter === "all" ||
                      r.category === allRequestsFilter
                  ).length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      No employee requests found for this filter.
                    </div>
                  )}
                </div>
              </section>

              {/* Workforce, Payroll & Compliance Summary */}
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Workforce, Payroll &amp; Compliance
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Organization-wide breakdown from employee records
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("employees")}
                    className="rounded-lg border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-indigo-900/60 dark:text-indigo-400"
                  >
                    Directory &rarr;
                  </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Work Mode Split
                    </p>
                    <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">
                      Remote:{" "}
                      <span className="font-bold">
                        {employees.filter((e) => e.workMode === "Remote").length}
                      </span>{" "}
                      &middot; Hybrid:{" "}
                      <span className="font-bold">
                        {employees.filter((e) => e.workMode === "Hybrid").length}
                      </span>{" "}
                      &middot; On-site:{" "}
                      <span className="font-bold">
                        {employees.filter((e) => e.workMode === "On-site").length}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Bank &amp; Payout Readiness
                    </p>
                    <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {linkedAccountsCount}
                      </span>{" "}
                      of {employees.length} payout accounts linked
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Onboarding Forms
                    </p>
                    <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-bold">{employees.length}</span>{" "}
                      completed &middot;{" "}
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        {
                          registeredUsers.filter(
                            (u) =>
                              !employeeEmailSet.has(
                                (u.email || "").trim().toLowerCase()
                              )
                          ).length
                        }
                      </span>{" "}
                      pending form
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Departments Active
                    </p>
                    <p className="mt-1.5 truncate text-xs text-slate-700 dark:text-slate-300">
                      {Array.from(
                        new Set(
                          employees
                            .map((e) => e.department)
                            .filter(Boolean)
                        )
                      ).join(", ") || "None yet"}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}

        {activeTab === "employees" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Employees &amp; Registered Accounts
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {employees.length} employee registration forms &middot;{" "}
                  {registeredUsers.length} registered user accounts in MongoDB.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, email, code, dept..."
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <Link
                  href="/register"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  + New Employee Form
                </Link>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEmployeeSubTab("forms")}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  employeeSubTab === "forms"
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                }`}
              >
                Employee Registration Forms ({filteredEmployees.length})
              </button>
              <button
                type="button"
                onClick={() => setEmployeeSubTab("registered")}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  employeeSubTab === "registered"
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                }`}
              >
                Registered Employee Accounts ({filteredRegisteredUsers.length})
              </button>
            </div>

            {employeeSubTab === "forms" ? (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-3 pr-4">Code</th>
                      <th className="py-3 pr-4">Employee</th>
                      <th className="py-3 pr-4">Role &amp; Department</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredEmployees.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-6 text-center text-sm text-slate-500 dark:text-slate-400"
                        >
                          No employee registration forms found.
                        </td>
                      </tr>
                    ) : (
                      filteredEmployees.map((emp) => {
                        const fullName = `${emp.firstName} ${emp.lastName}`.trim();
                        return (
                          <tr key={emp.id}>
                            <td className="py-3 pr-4 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                              {emp.employeeCode}
                            </td>
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-slate-900 dark:text-white">
                                {fullName}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {emp.email} &middot; {emp.phone}
                              </p>
                            </td>
                            <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">
                              {emp.jobTitle} &middot; {emp.department}
                            </td>
                            <td className="py-3 pr-4">
                              <StatusBadge status={emp.status || "Active"} />
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEmployeeForm(emp)}
                                  className="rounded-lg border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-indigo-900/60 dark:text-indigo-400"
                                >
                                  View Form
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReopenEmployeeForm(emp)}
                                  disabled={reopeningId === emp.id}
                                  className="rounded-lg border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-60 dark:border-amber-900/60 dark:text-amber-300"
                                >
                                  {reopeningId === emp.id
                                    ? "Reopening..."
                                    : "Reopen Form"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteEmployee(emp.id, fullName)
                                  }
                                  disabled={deletingId === emp.id}
                                  className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/60 dark:text-rose-400"
                                >
                                  {deletingId === emp.id ? "Removing..." : "Delete"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-3 pr-4">Registered Employee</th>
                      <th className="py-3 pr-4">Email</th>
                      <th className="py-3 pr-4">Account Status</th>
                      <th className="py-3 pr-4">Employee Form</th>
                      <th className="py-3 pr-4">Registered On</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredRegisteredUsers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-6 text-center text-sm text-slate-500 dark:text-slate-400"
                        >
                          No registered user accounts found.
                        </td>
                      </tr>
                    ) : (
                      filteredRegisteredUsers.map((user) => {
                        const normalizedEmail = (user.email || "")
                          .trim()
                          .toLowerCase();
                        const hasForm = employeeEmailSet.has(normalizedEmail);
                        const matchingEmp = hasForm
                          ? employees.find(
                              (e) =>
                                (e.email || "").trim().toLowerCase() ===
                                normalizedEmail
                            )
                          : null;

                        return (
                          <tr key={user.id}>
                            <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                              {user.fullName}
                            </td>
                            <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                              {user.email}
                            </td>
                            <td className="py-3 pr-4">
                              <StatusBadge status={user.status || "Registered"} />
                            </td>
                            <td className="py-3 pr-4">
                              <StatusBadge
                                status={hasForm ? "Completed" : "Form Pending"}
                              />
                            </td>
                            <td className="py-3 pr-4 text-xs text-slate-500 dark:text-slate-400">
                              {user.createdAt
                                ? formatDateToDDMMYYYY(user.createdAt)
                                : "—"}
                            </td>
                            <td className="py-3 text-right">
                              {matchingEmp ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEmployeeSubTab("forms");
                                    openEmployeeForm(matchingEmp);
                                  }}
                                  className="rounded-lg border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-indigo-900/60 dark:text-indigo-400"
                                >
                                  View Form
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  Awaiting form
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {selectedEmployee ? (
              <div className="mt-6 rounded-2xl border border-indigo-200 bg-slate-50 p-5 dark:border-indigo-900/60 dark:bg-slate-950">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedEmployee.firstName} {selectedEmployee.lastName} (
                    {selectedEmployee.employeeCode})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedEmployee(null)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
                  <div>
                    <span className="text-slate-500">Phone:</span>{" "}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {selectedEmployee.phone}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">DOB:</span>{" "}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {formatDateToDDMMYYYY(selectedEmployee.dateOfBirth) ||
                        "—"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Start Date:</span>{" "}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {formatDateToDDMMYYYY(selectedEmployee.startDate) || "—"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Work Mode:</span>{" "}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {selectedEmployee.workMode} (
                      {selectedEmployee.employmentType})
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Bank:</span>{" "}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {selectedEmployee.bankName || "—"}{" "}
                      {selectedEmployee.bankAccountNumber
                        ? `(${selectedEmployee.bankAccountNumber})`
                        : ""}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Dependents:</span>{" "}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {selectedEmployee.dependents?.length
                        ? selectedEmployee.dependents
                            .map((d) =>
                              d.relation ? `${d.name} (${d.relation})` : d.name
                            )
                            .join(", ")
                        : selectedEmployee.dependentName || "—"}
                    </strong>
                  </div>
                </div>

                {/* Admin: Assign Role & Employment Details */}
                <form
                  onSubmit={handleSaveRoleDetails}
                  className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Admin: Assign Role &amp; Employment Details
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Employee Code
                      </label>
                      <input
                        type="text"
                        value={roleForm.employeeCode}
                        onChange={(e) =>
                          setRoleForm((prev) => ({
                            ...prev,
                            employeeCode: e.target.value,
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Department
                      </label>
                      <select
                        value={roleForm.department}
                        onChange={(e) =>
                          setRoleForm((prev) => ({
                            ...prev,
                            department: e.target.value,
                          }))
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="Pending Assignment">
                          Pending Assignment
                        </option>
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Job Title
                      </label>
                      <input
                        type="text"
                        value={roleForm.jobTitle}
                        onChange={(e) =>
                          setRoleForm((prev) => ({
                            ...prev,
                            jobTitle: e.target.value,
                          }))
                        }
                        placeholder="e.g. Software Engineer"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Employment Type
                      </label>
                      <select
                        value={roleForm.employmentType}
                        onChange={(e) =>
                          setRoleForm((prev) => ({
                            ...prev,
                            employmentType: e.target.value,
                          }))
                        }
                        className={INPUT_CLASS}
                      >
                        {EMPLOYMENT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Work Mode
                      </label>
                      <select
                        value={roleForm.workMode}
                        onChange={(e) =>
                          setRoleForm((prev) => ({
                            ...prev,
                            workMode: e.target.value,
                          }))
                        }
                        className={INPUT_CLASS}
                      >
                        {WORK_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Start Date (DD/MM/YYYY)
                      </label>
                      <input
                        type="text"
                        value={roleForm.startDate}
                        onChange={(e) =>
                          setRoleForm((prev) => ({
                            ...prev,
                            startDate: e.target.value,
                          }))
                        }
                        placeholder="DD/MM/YYYY"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Status
                      </label>
                      <select
                        value={roleForm.status}
                        onChange={(e) =>
                          setRoleForm((prev) => ({
                            ...prev,
                            status: e.target.value,
                          }))
                        }
                        className={INPUT_CLASS}
                      >
                        {EMPLOYEE_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSavingRole}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                    >
                      {isSavingRole
                        ? "Saving..."
                        : "Save Role & Employment Details"}
                    </button>
                  </div>
                </form>
              </div>
            ) : null}
          </section>
        )}

        {activeTab === "all_requests" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  All Employee Requests
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Central queue for Leave, WFH, Comp-Off, Attendance
                  Regularization, Travel, Expense, and Helpdesk requests.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedRequestIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setBulkConfirmOpen(true)}
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Bulk Approve ({selectedRequestIds.length})
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={refreshRequests}
                  disabled={isRefreshingRequests}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  {isRefreshingRequests ? "Refreshing..." : "Refresh Queue"}
                </button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                { id: "all", label: `All (${requests.length})` },
                { id: "leave", label: `Leave / WFH / Comp-Off (${leaveRequests.length})` },
                { id: "attendance", label: `Regularizations (${regularizations.length})` },
                { id: "travel", label: `Travel (${requests.filter((r) => r.category === "travel").length})` },
                { id: "expense", label: `Expenses (${requests.filter((r) => r.category === "expense").length})` },
                { id: "helpdesk", label: `Helpdesk (${tickets.length})` },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => {
                    setAllRequestsFilter(pill.id);
                    setReqPage(1);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    allRequestsFilter === pill.id
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Search, Employee, Department, Date, Status, Sort */}
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
              <input
                type="search"
                value={reqSearch}
                onChange={(e) => {
                  setReqSearch(e.target.value);
                  setReqPage(1);
                }}
                placeholder="Search name, ID, reason..."
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <select
                value={reqEmployeeFilter}
                onChange={(e) => {
                  setReqEmployeeFilter(e.target.value);
                  setReqPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">All Employees</option>
                {Array.from(
                  new Map(
                    requests.map((r) => [r.employeeEmail, r.employeeName])
                  ).entries()
                ).map(([em, name]) => (
                  <option key={em} value={em}>
                    {name}
                  </option>
                ))}
              </select>
              <select
                value={reqDeptFilter}
                onChange={(e) => {
                  setReqDeptFilter(e.target.value);
                  setReqPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">All Departments</option>
                {Array.from(
                  new Set(requests.map((r) => r.department).filter(Boolean))
                ).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={reqDateFilter}
                onChange={(e) => {
                  setReqDateFilter(e.target.value);
                  setReqPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <select
                value={reqStatusFilter}
                onChange={(e) => {
                  setReqStatusFilter(e.target.value);
                  setReqPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="Policy Passed">Policy Passed</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
                <option value="Open">Open</option>
                <option value="Resolved">Resolved</option>
              </select>
              <select
                value={reqSort}
                onChange={(e) => setReqSort(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="oldest">Sort: Oldest First</option>
                <option value="employee">Sort: Employee Name</option>
                <option value="status">Sort: Status</option>
              </select>
            </div>

            {eligibleBulkIds.length > 0 ? (
              <div className="mt-3 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={
                      eligibleBulkIds.length > 0 &&
                      eligibleBulkIds.every((id) =>
                        selectedRequestIds.includes(id)
                      )
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedRequestIds(eligibleBulkIds);
                      } else {
                        setSelectedRequestIds([]);
                      }
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300"
                  />
                  Select all eligible on page ({eligibleBulkIds.length})
                </label>
              </div>
            ) : null}

            {requestsError ? (
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                <span>{requestsError}</span>
                <button
                  type="button"
                  onClick={refreshRequests}
                  className="font-semibold underline"
                >
                  Retry
                </button>
              </div>
            ) : null}

            <div className="mt-4 space-y-3">
              {paginatedRequests.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No matching employee requests found. Adjust your filters or
                  wait for new submissions.
                </div>
              ) : (
                paginatedRequests.map((item) => {
                  const isHelpdesk = item.category === "helpdesk";
                  const isPending =
                    item.status === "Pending" ||
                    item.status === "Pending Approval" ||
                    item.status === "Open" ||
                    item.status === "Policy Passed";
                  const eligibleForBulk = !isHelpdesk && isPending;
                  const busy = updatingRequestId === item.id;

                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm dark:border-slate-800 dark:bg-slate-950"
                    >
                      <div className="flex items-start gap-3">
                        {eligibleForBulk ? (
                          <input
                            type="checkbox"
                            checked={selectedRequestIds.includes(item.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedRequestIds((prev) => [
                                  ...prev,
                                  item.id,
                                ]);
                              } else {
                                setSelectedRequestIds((prev) =>
                                  prev.filter((x) => x !== item.id)
                                );
                              }
                            }}
                            className="mt-1 h-4 w-4 rounded border-slate-300"
                          />
                        ) : (
                          <span className="w-4" />
                        )}
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                              {item.category}
                            </span>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {item.employeeName}
                              {item.employeeCode
                                ? ` (${item.employeeCode})`
                                : ""}{" "}
                              &middot; {item.requestType}
                            </p>
                            {item.amount ? (
                              <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                ₹{item.amount}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {item.title}
                            {item.dateRange ? ` · ${item.dateRange}` : ""}
                            {item.reason && item.reason !== item.title
                              ? ` — ${item.reason}`
                              : ""}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.employeeEmail}
                            {item.department ? ` · ${item.department}` : ""}
                            {item.createdAt
                              ? ` · Submitted ${formatDateToDDMMYYYY(item.createdAt)}`
                              : ""}
                            {item.metadata?.receiptName
                              ? ` · Attachment: ${item.metadata.receiptName}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={item.status} />
                        <button
                          type="button"
                          onClick={() => {
                            setDetailRequest(item);
                            setDetailComment(item.adminNote || "");
                          }}
                          className="rounded-lg border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-indigo-900/60 dark:text-indigo-400"
                        >
                          Review
                        </button>
                        {isHelpdesk ? (
                          item.status !== "Resolved" ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleUpdateRequestStatus(item.id, "Resolved")
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              Resolve
                            </button>
                          ) : null
                        ) : isPending ? (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleUpdateRequestStatus(item.id, "Approved")
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleUpdateRequestStatus(item.id, "Rejected")
                              }
                              className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/60 dark:text-rose-400"
                            >
                              Reject
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination */}
            {filteredAllRequests.length > REQ_PAGE_SIZE ? (
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <span>
                  Page {safeReqPage} of {reqTotalPages} ({filteredAllRequests.length}{" "}
                  requests)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeReqPage <= 1}
                    onClick={() => setReqPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40 dark:border-slate-700"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={safeReqPage >= reqTotalPages}
                    onClick={() =>
                      setReqPage((p) => Math.min(reqTotalPages, p + 1))
                    }
                    className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40 dark:border-slate-700"
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </section>
        )}

        {activeTab === "leaves" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Leave, WFH &amp; Comp-Off Requests
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Review and approve Casual/Sick/Earned Leave, Work From Home,
                  and Comp-Off requests.
                </p>
              </div>
              <button
                type="button"
                onClick={refreshRequests}
                disabled={isRefreshingRequests}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {isRefreshingRequests ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLeaveSubTab("requests")}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  leaveSubTab === "requests"
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                }`}
              >
                Leave, WFH &amp; Comp-Off Requests ({leaveRequests.length})
              </button>
              <button
                type="button"
                onClick={() => setLeaveSubTab("config")}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  leaveSubTab === "config"
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                }`}
              >
                Leave Types, Policies, Holidays &amp; Workflows
              </button>
            </div>

            {leaveSubTab === "config" ? (
              <div className="mt-5">
                <AdminLeaveManagement employees={employees} />
              </div>
            ) : (
              <>
            <div className="mt-4 flex flex-wrap gap-2">
              {["All", "Leave", "Work From Home", "Comp-Off"].map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setLeaveFilter(filter)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    leaveFilter === filter
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>

            <div className="mt-6 space-y-3">
              {filteredLeaveRequests.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No Leave, WFH, or Comp-Off requests found.
                </div>
              ) : (
                filteredLeaveRequests.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {item.employeeName}
                        {item.employeeCode ? ` (${item.employeeCode})` : ""}{" "}
                        &middot; {item.requestType}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.dateRange || "—"} &mdash; {item.reason}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {item.employeeEmail}
                        {item.department ? ` · ${item.department}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={item.status} />
                      {item.status === "Pending" && (
                        <>
                          <button
                            type="button"
                            disabled={updatingRequestId === item.id}
                            onClick={() =>
                              handleUpdateRequestStatus(item.id, "Approved")
                            }
                            className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={updatingRequestId === item.id}
                            onClick={() =>
                              handleUpdateRequestStatus(item.id, "Rejected")
                            }
                            className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/60 dark:text-rose-400"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
              </>
            )}
          </section>
        )}

        {activeTab === "attendance" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Attendance &amp; Regularizations
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Review missed check-in/out, geo-fence exceptions, and shift
                  regularization requests.
                </p>
              </div>
              <button
                type="button"
                onClick={refreshRequests}
                disabled={isRefreshingRequests}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {isRefreshingRequests ? "Refreshing..." : "Refresh"}
              </button>
            </div>
            <div className="mt-6 space-y-3">
              {regularizations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No attendance regularization requests found.
                </div>
              ) : (
                regularizations.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {r.employeeName}
                        {r.employeeCode ? ` (${r.employeeCode})` : ""} &middot;{" "}
                        {r.requestType}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{r.dateRange || "—"}</span>{" "}
                        &mdash; {r.reason}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {r.employeeEmail}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={r.status} />
                      {r.status === "Pending" && (
                        <>
                          <button
                            type="button"
                            disabled={updatingRequestId === r.id}
                            onClick={() =>
                              handleUpdateRequestStatus(r.id, "Approved")
                            }
                            className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={updatingRequestId === r.id}
                            onClick={() =>
                              handleUpdateRequestStatus(r.id, "Rejected")
                            }
                            className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/60 dark:text-rose-400"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {activeTab === "expenses" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Expense &amp; Travel Requests
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Approve employee expense reimbursement claims and business
                  travel requisitions.
                </p>
              </div>
              <button
                type="button"
                onClick={refreshRequests}
                disabled={isRefreshingRequests}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {isRefreshingRequests ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {["All", "Expense Claims", "Travel Requisitions"].map(
                (filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setExpenseFilter(filter)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      expenseFilter === filter
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                    }`}
                  >
                    {filter}
                  </button>
                )
              )}
            </div>

            <div className="mt-6 space-y-3">
              {filteredExpenseTravelItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No expense claims or travel requisitions found.
                </div>
              ) : (
                filteredExpenseTravelItems.map((exp) => {
                  const canAct =
                    exp.status === "Pending" ||
                    exp.status === "Pending Approval" ||
                    exp.status === "Policy Passed";
                  return (
                    <div
                      key={exp.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm dark:border-slate-800 dark:bg-slate-950"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {exp.employeeName}
                          {exp.employeeCode ? ` (${exp.employeeCode})` : ""}{" "}
                          &middot; {exp.requestType}
                          {exp.amount ? ` (₹${exp.amount})` : ""}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {exp.title}
                          {exp.dateRange ? ` · ${exp.dateRange}` : ""}
                          {exp.reason && exp.reason !== exp.title
                            ? ` — ${exp.reason}`
                            : ""}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {exp.employeeEmail}
                          {exp.metadata?.travelMode
                            ? ` · Mode: ${exp.metadata.travelMode}`
                            : ""}
                          {exp.metadata?.receiptName
                            ? ` · Receipt: ${exp.metadata.receiptName}`
                            : ""}
                          {exp.metadata?.policyCheck
                            ? ` · ${exp.metadata.policyCheck}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={exp.status} />
                        {canAct && (
                          <>
                            <button
                              type="button"
                              disabled={updatingRequestId === exp.id}
                              onClick={() =>
                                handleUpdateRequestStatus(exp.id, "Approved")
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={updatingRequestId === exp.id}
                              onClick={() =>
                                handleUpdateRequestStatus(exp.id, "Rejected")
                              }
                              className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/60 dark:text-rose-400"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        {activeTab === "helpdesk" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Helpdesk Queue
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Resolve employee HR, IT, and Finance support tickets.
                </p>
              </div>
              <button
                type="button"
                onClick={refreshRequests}
                disabled={isRefreshingRequests}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {isRefreshingRequests ? "Refreshing..." : "Refresh"}
              </button>
            </div>
            <div className="mt-6 space-y-3">
              {tickets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No helpdesk tickets submitted yet.
                </div>
              ) : (
                tickets.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {t.requestType} &middot; {t.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t.employeeName}
                        {t.employeeCode ? ` (${t.employeeCode})` : ""} &middot;{" "}
                        {t.employeeEmail}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={t.status} />
                      {t.status !== "Resolved" ? (
                        <button
                          type="button"
                          disabled={updatingRequestId === t.id}
                          onClick={() =>
                            handleUpdateRequestStatus(t.id, "Resolved")
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          Resolve
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingRequestId === t.id}
                          onClick={() =>
                            handleUpdateRequestStatus(t.id, "Open")
                          }
                          className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {activeTab === "payroll" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Payroll &amp; Tax Administration
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Configure Annual CTC, salary split, PF, Professional Tax, TDS, and
              Tax Regime for each employee.
            </p>
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-3 pr-4">Employee</th>
                    <th className="py-3 pr-4">Annual CTC</th>
                    <th className="py-3 pr-4">Tax Regime</th>
                    <th className="py-3 pr-4">Deductions / Mo</th>
                    <th className="py-3 pr-4">Net Pay / Mo</th>
                    <th className="py-3 pr-4">Payout Account</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {employees.map((emp) => {
                    const p = payrolls.find(
                      (item) =>
                        item.employeeEmail ===
                        (emp.email || "").trim().toLowerCase()
                    );
                    const ctc = p?.annualCtc ?? 1056000;
                    const deductions = p?.totalDeductionsMonthly ?? 6500;
                    const net = p?.netMonthly ?? 81500;
                    const regime = p?.taxRegime || "New Regime";

                    return (
                      <tr key={emp.id}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {emp.firstName} {emp.lastName} ({emp.employeeCode})
                          </p>
                          <p className="text-xs text-slate-500">
                            {emp.department}
                          </p>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                          ₹{ctc.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-300">
                          {regime}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-rose-600 dark:text-rose-400">
                          ₹{deductions.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          ₹{net.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge
                            status={
                              emp.bankAccountNumber ? "Linked" : "Missing Bank"
                            }
                          />
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openPayrollEditor(emp)}
                            className="rounded-lg border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-indigo-900/60 dark:text-indigo-400"
                          >
                            Edit Payroll &amp; Tax
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {editingPayrollEmp ? (
              <form
                onSubmit={handleSavePayroll}
                className="mt-6 rounded-2xl border border-indigo-200 bg-slate-50 p-5 dark:border-indigo-900/60 dark:bg-slate-950"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Configure Payroll &amp; Tax:{" "}
                    {editingPayrollEmp.firstName} {editingPayrollEmp.lastName} (
                    {editingPayrollEmp.employeeCode})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingPayrollEmp(null)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900"
                  >
                    Close
                  </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Annual CTC (₹)
                    </label>
                    <input
                      type="number"
                      value={payrollForm.annualCtc}
                      onChange={(e) =>
                        setPayrollForm((prev) => ({
                          ...prev,
                          annualCtc: Number(e.target.value),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Basic (%)
                    </label>
                    <input
                      type="number"
                      value={payrollForm.basicPercent}
                      onChange={(e) =>
                        setPayrollForm((prev) => ({
                          ...prev,
                          basicPercent: Number(e.target.value),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      HRA (%)
                    </label>
                    <input
                      type="number"
                      value={payrollForm.hraPercent}
                      onChange={(e) =>
                        setPayrollForm((prev) => ({
                          ...prev,
                          hraPercent: Number(e.target.value),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Tax Regime
                    </label>
                    <select
                      value={payrollForm.taxRegime}
                      onChange={(e) =>
                        setPayrollForm((prev) => ({
                          ...prev,
                          taxRegime: e.target.value,
                        }))
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="New Regime">New Regime</option>
                      <option value="Old Regime">Old Regime</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      PF / Month (₹)
                    </label>
                    <input
                      type="number"
                      value={payrollForm.pfMonthly}
                      onChange={(e) =>
                        setPayrollForm((prev) => ({
                          ...prev,
                          pfMonthly: Number(e.target.value),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Professional Tax / Month (₹)
                    </label>
                    <input
                      type="number"
                      value={payrollForm.professionalTaxMonthly}
                      onChange={(e) =>
                        setPayrollForm((prev) => ({
                          ...prev,
                          professionalTaxMonthly: Number(e.target.value),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      TDS (Income Tax) / Month (₹)
                    </label>
                    <input
                      type="number"
                      value={payrollForm.tdsMonthly}
                      onChange={(e) =>
                        setPayrollForm((prev) => ({
                          ...prev,
                          tdsMonthly: Number(e.target.value),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSavingPayroll}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isSavingPayroll ? "Saving..." : "Save Payroll & Tax"}
                  </button>
                </div>
              </form>
            ) : null}
          </section>
        )}

        {activeTab === "bank" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Bank &amp; Dependents Directory
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Verify employee bank accounts, IFSC codes, and declared dependents.
            </p>
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-3 pr-4">Employee</th>
                    <th className="py-3 pr-4">Bank &amp; Account</th>
                    <th className="py-3 pr-4">IFSC</th>
                    <th className="py-3">Dependents</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {employees.map((emp) => (
                    <tr key={emp.id}>
                      <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                        {emp.firstName} {emp.lastName}
                      </td>
                      <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                        {emp.bankName || "—"}{" "}
                        {emp.bankAccountNumber
                          ? `(${emp.bankAccountNumber})`
                          : ""}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {emp.ifscCode || "—"}
                      </td>
                      <td className="py-3 text-xs text-slate-600 dark:text-slate-300">
                        {emp.dependents?.length
                          ? emp.dependents
                              .map((d) => `${d.name} (${d.relation})`)
                              .join(", ")
                          : emp.dependentName || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "performance" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Performance &amp; OKRs
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Organization-wide goal attainment and onboarding milestones across{" "}
              {employees.length} employees.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <AdminKpiCard
                title="AVG OKR ATTAINMENT"
                value="74%"
                subtitle="Across active departments"
                icon="okr"
              />
              <AdminKpiCard
                title="ONBOARDED STAFF"
                value={employees.length}
                subtitle="With active role goals"
                icon="employees"
              />
              <AdminKpiCard
                title="DEPARTMENTS"
                value={
                  new Set(employees.map((e) => e.department).filter(Boolean))
                    .size
                }
                subtitle="Tracked in OKR cycle"
                icon="lms"
              />
            </div>
          </section>
        )}

        {activeTab === "lms" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              LMS &amp; Compliance
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Mandatory workplace safety, POSH, and security compliance status.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <AdminKpiCard
                title="COMPLIANCE RATE"
                value="50%"
                subtitle="Mandatory onboarding courses"
                icon="lms"
              />
              <AdminKpiCard
                title="ACTIVE LEARNERS"
                value={employees.length}
                subtitle="Enrolled in compliance track"
                icon="employees"
              />
            </div>
          </section>
        )}

        {activeTab === "rewards" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Rewards &amp; Pulse
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Organization recognition and employee engagement pulse.
            </p>
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              Peer kudos and pulse check-ins are active for all {employees.length}{" "}
              employees.
            </div>
          </section>
        )}

        {activeTab === "orgchart" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Organization Chart
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Live department hierarchy from MongoDB employee records.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from(
                new Set(
                  employees.map((e) => e.department || "Pending Assignment")
                )
              ).map((dept) => {
                const members = employees.filter(
                  (e) => (e.department || "Pending Assignment") === dept
                );
                return (
                  <div
                    key={dept}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {dept} ({members.length})
                    </p>
                    <ul className="mt-3 space-y-1.5 text-xs">
                      {members.map((m) => (
                        <li
                          key={m.id}
                          className="flex items-center justify-between text-slate-700 dark:text-slate-300"
                        >
                          <span className="font-semibold">
                            {m.firstName} {m.lastName}
                          </span>
                          <span className="text-slate-500">{m.jobTitle}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Bulk Approve Confirmation Modal */}
      {bulkConfirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Confirm Bulk Approval
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              You are about to approve{" "}
              <strong>{selectedRequestIds.length}</strong> selected request(s)
              and notify the employees.
            </p>
            <textarea
              rows={3}
              value={bulkComment}
              onChange={(e) => setBulkComment(e.target.value)}
              placeholder="Optional admin comment..."
              className="mt-4 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkConfirmOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBulkSubmitting}
                onClick={handleBulkApprove}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isBulkSubmitting ? "Approving..." : "Confirm Approve All"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Request Detail & Audit Trail Modal */}
      {detailRequest ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {detailRequest.category} &middot; {detailRequest.requestType}
                </span>
                <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {detailRequest.employeeName}
                  {detailRequest.employeeCode
                    ? ` (${detailRequest.employeeCode})`
                    : ""}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {detailRequest.employeeEmail}
                  {detailRequest.department
                    ? ` · ${detailRequest.department}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailRequest(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950">
              <p>
                <span className="text-slate-500">Title:</span>{" "}
                <strong>{detailRequest.title}</strong>
              </p>
              {detailRequest.dateRange ? (
                <p>
                  <span className="text-slate-500">Dates:</span>{" "}
                  <strong>{detailRequest.dateRange}</strong>
                </p>
              ) : null}
              {detailRequest.amount ? (
                <p>
                  <span className="text-slate-500">Amount:</span>{" "}
                  <strong>₹{detailRequest.amount}</strong>
                </p>
              ) : null}
              {detailRequest.reason ? (
                <p>
                  <span className="text-slate-500">Reason / Details:</span>{" "}
                  <strong>{detailRequest.reason}</strong>
                </p>
              ) : null}
              <p>
                <span className="text-slate-500">Current Status:</span>{" "}
                <StatusBadge status={detailRequest.status} />
              </p>
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Admin Comment
              </label>
              <textarea
                rows={2}
                value={detailComment}
                onChange={(e) => setDetailComment(e.target.value)}
                placeholder="Add decision comment for audit trail & employee notification..."
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {detailRequest.category === "helpdesk" ? (
                  <button
                    type="button"
                    disabled={updatingRequestId === detailRequest.id}
                    onClick={() =>
                      handleUpdateRequestStatus(
                        detailRequest.id,
                        "Resolved",
                        detailComment
                      )
                    }
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    Resolve Ticket
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={updatingRequestId === detailRequest.id}
                      onClick={() =>
                        handleUpdateRequestStatus(
                          detailRequest.id,
                          "Approved",
                          detailComment
                        )
                      }
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={updatingRequestId === detailRequest.id}
                      onClick={() =>
                        handleUpdateRequestStatus(
                          detailRequest.id,
                          "Rejected",
                          detailComment
                        )
                      }
                      className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/60 dark:text-rose-400"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Audit Trail
              </p>
              <div className="mt-2 space-y-2">
                {Array.isArray(detailRequest.auditTrail) &&
                detailRequest.auditTrail.length > 0 ? (
                  detailRequest.auditTrail.map((entry, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-950"
                    >
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {entry.action} by {entry.actorEmail}
                      </p>
                      {entry.comment ? (
                        <p className="text-slate-600 dark:text-slate-300">
                          &ldquo;{entry.comment}&rdquo;
                        </p>
                      ) : null}
                      <p className="text-slate-400">
                        {entry.timestamp
                          ? new Date(entry.timestamp).toLocaleString()
                          : ""}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">
                    Submitted on{" "}
                    {detailRequest.createdAt
                      ? new Date(detailRequest.createdAt).toLocaleString()
                      : "—"}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
