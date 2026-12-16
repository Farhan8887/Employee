"use client";

import { useEffect, useState } from "react";
import MonthWiseHolidayCalendar from "./MonthWiseHolidayCalendar";
import { useToast } from "./ToastProvider";

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";

export default function AdminLeaveManagement({ employees = [] }) {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState("types"); // types | policies | calendars | workflows
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState({
    leaveTypes: [],
    policies: [],
    assignments: [],
    calendars: [],
    workflows: [],
    recentLedger: [],
  });

  // Leave Type form
  const [typeForm, setTypeForm] = useState({
    id: "",
    name: "",
    code: "",
    paid: true,
    unit: "days",
    attachmentRequired: false,
    attachmentThresholdDays: 0,
  });

  // Policy Assignment form
  const [assignForm, setAssignForm] = useState({
    policyId: "",
    targetType: "all",
    targetValue: "all",
    effectiveFrom: new Date().toISOString().slice(0, 10),
  });

  // Holiday form & selected location calendar
  const [selectedCalendarId, setSelectedCalendarId] = useState("");
  const [newCalLocation, setNewCalLocation] = useState("");
  const [newCalYear, setNewCalYear] = useState(new Date().getFullYear());
  const [holidayForm, setHolidayForm] = useState({
    name: "",
    date: "",
    type: "mandatory",
    recurring: false,
  });

  // Accrual period & Year-End Carry-Forward
  const [accrualPeriod, setAccrualPeriod] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [carryForwardYear, setCarryForwardYear] = useState(
    new Date().getFullYear()
  );

  useEffect(() => {
    let active = true;
    fetch("/api/leave/admin", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) {
          setConfig(data);
          if (data.policies?.[0]?.id) {
            setAssignForm((prev) => ({ ...prev, policyId: data.policies[0].id }));
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function postAction(action, payload) {
    const res = await fetch("/api/leave/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast({ type: "error", message: data?.message || "Action failed." });
      return null;
    }
    if (data.config) setConfig(data.config);
    return data;
  }

  async function handleSaveType(e) {
    e.preventDefault();
    const action = typeForm.id ? "update_type" : "create_type";
    const res = await postAction(action, { payload: typeForm });
    if (res) {
      showToast({
        type: "success",
        message: typeForm.id ? "Leave type updated." : "Leave type created.",
      });
      setTypeForm({
        id: "",
        name: "",
        code: "",
        paid: true,
        unit: "days",
        attachmentRequired: false,
        attachmentThresholdDays: 0,
      });
    }
  }

  async function handleToggleTypeStatus(id, status) {
    const res = await postAction("toggle_type_status", { id, status });
    if (res) {
      showToast({ type: "info", message: `Leave type marked ${status}.` });
    }
  }

  async function handleAssignPolicy(e) {
    e.preventDefault();
    const res = await postAction("assign_policy", { payload: assignForm });
    if (res) {
      showToast({ type: "success", message: "Policy assigned." });
    }
  }

  async function handleRunAccrual() {
    const res = await postAction("run_accrual", { periodKey: accrualPeriod });
    if (res) {
      showToast({
        type: "success",
        message: `Accrual (${res.periodKey}): ${res.credited} credit(s) posted.`,
      });
    }
  }

  async function handleRunYearEnd() {
    const res = await postAction("run_year_end", {
      fromYear: carryForwardYear,
    });
    if (res) {
      showToast({
        type: "success",
        message: `Carry-Forward (${res.fromYear}): ${res.carried} carried forward, ${res.lapsed} lapsed.`,
      });
    }
  }

  async function handleAddHoliday(e) {
    e.preventDefault();
    const cal =
      config.calendars.find((c) => c.id === selectedCalendarId) ||
      config.calendars[0];
    if (!cal || !holidayForm.name.trim() || !holidayForm.date) return;
    const updatedHolidays = [
      ...(cal.holidays || []),
      {
        id: `hol-${Date.now()}`,
        ...holidayForm,
      },
    ];
    const res = await postAction("save_calendar", {
      payload: { ...cal, holidays: updatedHolidays },
    });
    if (res) {
      showToast({
        type: "success",
        message: `Holiday added to ${cal.location || "calendar"}.`,
      });
      setHolidayForm({ name: "", date: "", type: "mandatory", recurring: false });
    }
  }

  async function handleCreateLocationCalendar(e) {
    e.preventDefault();
    if (!newCalLocation.trim()) return;
    const res = await postAction("save_calendar", {
      payload: {
        year: Number(newCalYear) || new Date().getFullYear(),
        location: newCalLocation.trim(),
        name: `${newCalYear} ${newCalLocation.trim()} Holiday Calendar`,
        weeklyOffs: [0, 6],
        optionalQuota: 2,
        holidays: [],
      },
    });
    if (res?.calendar?.id) {
      setSelectedCalendarId(res.calendar.id);
      setNewCalLocation("");
      showToast({
        type: "success",
        message: `Created ${res.calendar.location} holiday calendar.`,
      });
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950">
        Loading Leave Management configuration...
      </div>
    );
  }

  const activeCalendar =
    config.calendars.find((c) => c.id === selectedCalendarId) ||
    config.calendars[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "types", label: `Leave Types (${config.leaveTypes.length})` },
          { id: "policies", label: `Leave Policies (${config.policies.length})` },
          { id: "calendars", label: `Holiday Calendars (${config.calendars.length})` },
          { id: "workflows", label: `Approval Workflows (${config.workflows.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              subTab === t.id
                ? "bg-indigo-600 text-white"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "types" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveType}
            className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-950"
          >
            <input
              type="text"
              placeholder="Leave Name (e.g. Casual Leave)"
              value={typeForm.name}
              onChange={(e) =>
                setTypeForm((p) => ({ ...p, name: e.target.value }))
              }
              className={INPUT_CLASS}
            />
            <input
              type="text"
              placeholder="Code (e.g. CL)"
              value={typeForm.code}
              onChange={(e) =>
                setTypeForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))
              }
              className={INPUT_CLASS}
            />
            <select
              value={typeForm.unit}
              onChange={(e) =>
                setTypeForm((p) => ({ ...p, unit: e.target.value }))
              }
              className={INPUT_CLASS}
            >
              <option value="days">Days</option>
              <option value="half-days">Half-days</option>
              <option value="hours">Hours</option>
            </select>
            <div className="flex items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={typeForm.paid}
                  onChange={(e) =>
                    setTypeForm((p) => ({ ...p, paid: e.target.checked }))
                  }
                />
                Paid
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={typeForm.attachmentRequired}
                  onChange={(e) =>
                    setTypeForm((p) => ({
                      ...p,
                      attachmentRequired: e.target.checked,
                    }))
                  }
                />
                Attachment
              </label>
            </div>
            <div className="sm:col-span-4 flex justify-end gap-2">
              {typeForm.id ? (
                <button
                  type="button"
                  onClick={() =>
                    setTypeForm({
                      id: "",
                      name: "",
                      code: "",
                      paid: true,
                      unit: "days",
                      attachmentRequired: false,
                      attachmentThresholdDays: 0,
                    })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                >
                  Cancel Edit
                </button>
              ) : null}
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {typeForm.id ? "Update Leave Type" : "+ Create Leave Type"}
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {config.leaveTypes.map((lt) => (
              <div
                key={lt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-xs dark:border-slate-800"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {lt.name} ({lt.code}) &middot; {lt.paid ? "Paid" : "Unpaid"} &middot;{" "}
                    {lt.unit}
                  </p>
                  <p className="text-slate-500">
                    Status: <strong className="uppercase">{lt.status}</strong>
                    {lt.attachmentRequired ? " · Attachment required" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTypeForm(lt)}
                    className="rounded-lg border border-indigo-200 px-2.5 py-1 font-semibold text-indigo-600"
                  >
                    Edit
                  </button>
                  {lt.status !== "active" ? (
                    <button
                      type="button"
                      onClick={() => handleToggleTypeStatus(lt.id, "active")}
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white"
                    >
                      Activate
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleTypeStatus(lt.id, "inactive")}
                      className="rounded-lg border border-amber-300 px-2.5 py-1 font-semibold text-amber-700"
                    >
                      Deactivate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleTypeStatus(lt.id, "archived")}
                    className="rounded-lg border border-rose-200 px-2.5 py-1 font-semibold text-rose-600"
                  >
                    Archive
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "policies" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Idempotent Scheduled Accrual
              </p>
              <p className="text-[11px] text-slate-500">
                Safely run monthly accrual for {accrualPeriod} (deduplicated by
                idempotency key).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="month"
                value={accrualPeriod}
                onChange={(e) => setAccrualPeriod(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={handleRunAccrual}
                className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Run Accrual
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Year-End Carry-Forward &amp; Lapse
              </p>
              <p className="text-[11px] text-slate-500">
                Carry forward unused leave up to policy limits for{" "}
                {carryForwardYear} (idempotent).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={carryForwardYear}
                onChange={(e) => setCarryForwardYear(Number(e.target.value))}
                className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={handleRunYearEnd}
                className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Run Carry-Forward
              </button>
            </div>
          </div>

          <form
            onSubmit={handleAssignPolicy}
            className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-950"
          >
            <select
              value={assignForm.policyId}
              onChange={(e) =>
                setAssignForm((p) => ({ ...p, policyId: e.target.value }))
              }
              className={INPUT_CLASS}
            >
              {config.policies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={assignForm.targetType}
              onChange={(e) =>
                setAssignForm((p) => ({ ...p, targetType: e.target.value }))
              }
              className={INPUT_CLASS}
            >
              <option value="all">All Employees</option>
              <option value="department">Department</option>
              <option value="employee">Specific Employee</option>
            </select>
            <input
              type="text"
              placeholder={
                assignForm.targetType === "employee"
                  ? "Employee email"
                  : assignForm.targetType === "department"
                    ? "Department name"
                    : "all"
              }
              value={assignForm.targetValue}
              onChange={(e) =>
                setAssignForm((p) => ({ ...p, targetValue: e.target.value }))
              }
              className={INPUT_CLASS}
            />
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Assign Policy ({employees.length} staff)
            </button>
          </form>

          {config.policies.map((pol) => (
            <div
              key={pol.id}
              className="rounded-2xl border border-slate-200 p-4 text-xs dark:border-slate-800"
            >
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {pol.name} ({pol.cycle})
              </p>
              <p className="text-slate-500">{pol.description}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {(pol.rules || []).map((r) => (
                  <div
                    key={r.leaveTypeCode}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <p className="font-bold text-slate-900 dark:text-white">
                      {r.leaveTypeName} ({r.leaveTypeCode})
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      Entitlement: {r.annualEntitlement} &middot; Accrual:{" "}
                      {r.accrualMethod} ({r.accrualAmount})
                    </p>
                    <p className="text-slate-500">
                      Carry-forward: {r.carryForwardLimit} &middot; Max:{" "}
                      {r.maxBalance} &middot; Sandwich:{" "}
                      {r.sandwichRule ? "Yes" : "No"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === "calendars" && activeCalendar && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Select Location Calendar:
              </span>
              <select
                value={activeCalendar.id}
                onChange={(e) => setSelectedCalendarId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                {config.calendars.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.location} ({c.year})
                  </option>
                ))}
              </select>
            </div>

            <form
              onSubmit={handleCreateLocationCalendar}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                placeholder="New Location (e.g. Mumbai)"
                value={newCalLocation}
                onChange={(e) => setNewCalLocation(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="number"
                value={newCalYear}
                onChange={(e) => setNewCalYear(Number(e.target.value))}
                className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                + Add Location
              </button>
            </form>
          </div>

          <form
            onSubmit={handleAddHoliday}
            className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-950"
          >
            <input
              type="text"
              placeholder="Holiday name"
              value={holidayForm.name}
              onChange={(e) =>
                setHolidayForm((p) => ({ ...p, name: e.target.value }))
              }
              className={INPUT_CLASS}
            />
            <input
              type="date"
              value={holidayForm.date}
              onChange={(e) =>
                setHolidayForm((p) => ({ ...p, date: e.target.value }))
              }
              className={INPUT_CLASS}
            />
            <select
              value={holidayForm.type}
              onChange={(e) =>
                setHolidayForm((p) => ({ ...p, type: e.target.value }))
              }
              className={INPUT_CLASS}
            >
              <option value="mandatory">Mandatory</option>
              <option value="optional">Optional</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              + Add Holiday
            </button>
          </form>

          <MonthWiseHolidayCalendar calendar={activeCalendar} />
        </div>
      )}

      {subTab === "workflows" && (
        <div className="space-y-3">
          {config.workflows.map((wf) => (
            <div
              key={wf.id}
              className="rounded-2xl border border-slate-200 p-4 text-xs dark:border-slate-800"
            >
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {wf.name} (Type: {wf.leaveTypeCode}, Min Days: {wf.minDays})
              </p>
              <p className="mt-1 text-slate-500">
                Require comment on reject:{" "}
                <strong>{wf.requireRejectComment ? "Yes" : "No"}</strong>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(wf.steps || []).map((s) => (
                  <span
                    key={s.order}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 font-semibold text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-300"
                  >
                    Step {s.order}: {s.label}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
