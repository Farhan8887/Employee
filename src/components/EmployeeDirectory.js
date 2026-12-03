"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DEPARTMENTS, EMPLOYMENT_TYPES } from "@/lib/validation";

function DetailItem({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-slate-900 dark:text-slate-100">
        {value || <span className="text-slate-400 dark:text-slate-500">&mdash;</span>}
      </dd>
    </div>
  );
}

export default function EmployeeDirectory({ initialEmployees }) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [deletedIds, setDeletedIds] = useState([]);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [errorBanner, setErrorBanner] = useState("");

  const activeEmployees = initialEmployees.filter(
    (emp) => !deletedIds.includes(emp.id)
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredEmployees = activeEmployees.filter((emp) => {
    if (departmentFilter !== "all" && emp.department !== departmentFilter) {
      return false;
    }
    if (typeFilter !== "all" && emp.employmentType !== typeFilter) {
      return false;
    }
    if (!normalizedSearch) {
      return true;
    }
    const haystack = [
      emp.employeeCode,
      emp.firstName,
      emp.lastName,
      `${emp.firstName} ${emp.lastName}`,
      emp.email,
      emp.gender,
      emp.jobTitle,
      emp.department,
      emp.city,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedSearch);
  });

  async function handleDelete(id) {
    setDeletingId(id);
    setErrorBanner("");
    try {
      const response = await fetch(`/api/employees/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        setErrorBanner(result.message || "Failed to delete employee record.");
        return;
      }

      setDeletedIds((prev) => [...prev, id]);
      setConfirmDeleteId(null);
      if (selectedEmployee?.id === id) {
        setSelectedEmployee(null);
      }
      router.refresh();
    } catch {
      setErrorBanner("Network error while deleting employee record.");
    } finally {
      setDeletingId(null);
    }
  }

  function clearFilters() {
    setSearchQuery("");
    setDepartmentFilter("all");
    setTypeFilter("all");
  }

  return (
    <div className="space-y-6">
      {errorBanner ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {errorBanner}
        </div>
      ) : null}

      {/* Filter Toolbar */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-[1fr_200px_180px] dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label htmlFor="employee-search" className="sr-only">
            Search employees
          </label>
          <input
            id="employee-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, code, email, or job title..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div>
          <label htmlFor="department-filter" className="sr-only">
            Filter by department
          </label>
          <select
            id="department-filter"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="all">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="type-filter" className="sr-only">
            Filter by employment type
          </label>
          <select
            id="type-filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="all">All Types</option>
            {EMPLOYMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Empty States or Employee Table */}
      {activeEmployees.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            No employees stored in database yet
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Register an employee to see their record appear here immediately.
          </p>
          <Link
            href="/register"
            className="mt-5 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Register First Employee
          </Link>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            No matching employees found
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try adjusting your search text or filter selections.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-5 py-3.5">
                    Employee
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Contact
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Department &amp; Role
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Arrangement
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Start Date
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-4 align-top">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {emp.firstName} {emp.lastName}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {emp.employeeCode}
                        </span>
                        {emp.gender || emp.age !== null ? (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {[
                              emp.gender,
                              emp.age !== null ? `${emp.age} yrs` : "",
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-5 py-4 align-top">
                      <div className="flex flex-wrap items-center gap-1.5 text-slate-900 dark:text-slate-100">
                        <span>{emp.email}</span>
                        {emp.emailVerified ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            Verified
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {emp.phone}
                      </div>
                    </td>

                    <td className="px-5 py-4 align-top">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {emp.jobTitle}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {emp.department}
                      </div>
                    </td>

                    <td className="px-5 py-4 align-top">
                      <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {emp.employmentType}
                      </span>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {emp.workMode}
                      </div>
                    </td>

                    <td className="px-5 py-4 align-top font-mono text-xs text-slate-600 dark:text-slate-300">
                      {emp.startDate}
                    </td>

                    <td className="px-5 py-4 align-top text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedEmployee(emp)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Details
                        </button>

                        {confirmDeleteId === emp.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === emp.id}
                              onClick={() => handleDelete(emp.id)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                            >
                              {deletingId === emp.id ? "Removing..." : "Confirm"}
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === emp.id}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(emp.id)}
                            className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/50"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
            Showing {filteredEmployees.length} of {activeEmployees.length}{" "}
            {activeEmployees.length === 1 ? "employee" : "employees"}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedEmployee ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="employee-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedEmployee(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <span className="inline-block rounded bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {selectedEmployee.employeeCode}
                </span>
                <h2
                  id="employee-detail-title"
                  className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white"
                >
                  {selectedEmployee.firstName} {selectedEmployee.lastName}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {selectedEmployee.jobTitle} &middot;{" "}
                  {selectedEmployee.department}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmployee(null)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <DetailItem
                label="Email"
                value={
                  selectedEmployee.emailVerified
                    ? `${selectedEmployee.email} (Verified)`
                    : selectedEmployee.email
                }
              />
              <DetailItem label="Phone" value={selectedEmployee.phone} />
              <DetailItem label="Gender" value={selectedEmployee.gender} />
              <DetailItem
                label="Age"
                value={
                  selectedEmployee.age !== null &&
                  selectedEmployee.age !== undefined
                    ? `${selectedEmployee.age} years`
                    : ""
                }
              />
              <DetailItem
                label="Date of Birth"
                value={selectedEmployee.dateOfBirth}
              />
              <DetailItem
                label="Start Date"
                value={selectedEmployee.startDate}
              />
              <DetailItem
                label="Employment Type"
                value={selectedEmployee.employmentType}
              />
              <DetailItem label="Work Mode" value={selectedEmployee.workMode} />
              <DetailItem
                label="Street Address"
                value={selectedEmployee.address}
              />
              <DetailItem
                label="City / Country"
                value={[selectedEmployee.city, selectedEmployee.country]
                  .filter(Boolean)
                  .join(", ")}
              />
              <DetailItem
                label="Emergency Contact"
                value={selectedEmployee.emergencyContactName}
              />
              <DetailItem
                label="Emergency Phone"
                value={selectedEmployee.emergencyContactPhone}
              />
              <DetailItem
                label="Database Record ID"
                value={selectedEmployee.id}
              />
              <DetailItem
                label="Registered At (UTC)"
                value={selectedEmployee.createdAt}
              />
            </dl>
          </div>
        </div>
      ) : null}
    </div>
  );
}
