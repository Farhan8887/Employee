"use client";

import { useEffect, useRef, useState } from "react";
import DateOfBirthInput from "./DateOfBirthInput";
import MonthWiseHolidayCalendar from "./MonthWiseHolidayCalendar";
import { useToast } from "./ToastProvider";
import { formatDateToDDMMYYYY } from "@/lib/validation";

function StatCard({ label, value, accent = "text-slate-900 dark:text-white" }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className={`mt-1 text-lg font-bold ${accent}`}>{value}</p>
    </div>
  );
}

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";

function buildEmployeePayload(employee) {
  if (!employee) return {};
  return {
    employeeId: employee.id || null,
    employeeCode: employee.employeeCode || "",
    employeeName:
      `${employee.firstName || ""} ${employee.lastName || ""}`.trim() ||
      employee.email ||
      "Employee",
    employeeEmail: employee.email || "",
    department: employee.department || "",
  };
}

async function fetchSavedRequests(category) {
  try {
    const query = category ? `?category=${encodeURIComponent(category)}` : "";
    const res = await fetch(`/api/requests${query}`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.requests) ? data.requests : [];
  } catch {
    return [];
  }
}

async function persistEmployeeRequest(payload) {
  try {
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        message: data?.message || "Failed to save request to server.",
      };
    }
    return { ok: true, request: data?.request || null };
  } catch {
    return { ok: false, message: "Network error while submitting request." };
  }
}

export function LeaveWfhModule({ employee }) {
  const { showToast } = useToast();
  const [leaveType, setLeaveType] = useState("Work From Home");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reason, setReason] = useState("");
  const [compOffFromDate, setCompOffFromDate] = useState("");
  const [compOffToDate, setCompOffToDate] = useState("");
  const [compOffReason, setCompOffReason] = useState("");
  const [portalBalances, setPortalBalances] = useState([]);
  const [portalLedger, setPortalLedger] = useState([]);
  const [portalPolicyName, setPortalPolicyName] = useState("");
  const [portalCalendar, setPortalCalendar] = useState(null);
  const [portalCalendars, setPortalCalendars] = useState([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState("");
  const [showHolidayCalendar, setShowHolidayCalendar] = useState(false);
  const [previewInfo, setPreviewInfo] = useState(null);
  const [requests, setRequests] = useState([
    {
      id: "demo-leave-1",
      type: "Work From Home",
      range: formatDateToDDMMYYYY(employee.startDate) || "03/12/2026",
      reason: "Onboarding setup",
      status: "Approved",
    },
  ]);

  useEffect(() => {
    let active = true;
    fetch("/api/leave/portal", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.balances)) setPortalBalances(data.balances);
        if (Array.isArray(data.ledger)) setPortalLedger(data.ledger);
        if (data.policy?.name) setPortalPolicyName(data.policy.name);
        if (Array.isArray(data.calendars)) {
          setPortalCalendars(data.calendars);
        }
        if (data.calendar) {
          setPortalCalendar(data.calendar);
          setSelectedCalendarId(data.calendar.id || "");
        }
      })
      .catch(() => {});
    fetchSavedRequests("leave").then((saved) => {
      if (!active || saved.length === 0) return;
      setRequests(
        saved.map((r) => ({
          id: r.id,
          type: r.requestType,
          range: r.dateRange || "—",
          reason: r.reason || r.title,
          status: r.status,
        }))
      );
    });
    return () => {
      active = false;
    };
  }, [employee?.email]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!fromDate.trim() || !reason.trim()) {
      showToast({
        type: "error",
        message: "Please enter a date and reason for your request.",
      });
      return;
    }
    const range = toDate.trim()
      ? `${fromDate.trim()} → ${toDate.trim()}`
      : fromDate.trim();
    const trimmedReason = reason.trim();
    const result = await persistEmployeeRequest({
      ...buildEmployeePayload(employee),
      category: "leave",
      requestType: leaveType,
      title: leaveType,
      dateRange: range,
      reason: trimmedReason,
      status: "Pending",
    });
    if (!result.ok) {
      showToast({ type: "error", message: result.message });
      return;
    }
    const saved = result.request;

    setRequests((prev) => [
      {
        id: saved?.id || Date.now(),
        type: leaveType,
        range,
        reason: trimmedReason,
        status: saved?.status || "Pending",
      },
      ...prev.filter((item) => !String(item.id).startsWith("demo-")),
    ]);
    setFromDate("");
    setToDate("");
    setReason("");
    showToast({
      type: "success",
      title: "Request Submitted",
      message: `${leaveType} request submitted for approval.`,
    });
  }

  async function handleCompOffSubmit(e) {
    e.preventDefault();
    if (
      !compOffFromDate.trim() ||
      !compOffToDate.trim() ||
      !compOffReason.trim()
    ) {
      showToast({
        type: "error",
        message: "Please enter From Date, To Date, and Reason for Comp-Off.",
      });
      return;
    }
    const range = `${compOffFromDate.trim()} → ${compOffToDate.trim()}`;
    const trimmedReason = compOffReason.trim();
    const result = await persistEmployeeRequest({
      ...buildEmployeePayload(employee),
      category: "leave",
      requestType: "Comp-Off",
      title: "Comp-Off",
      dateRange: range,
      reason: trimmedReason,
      status: "Pending",
    });
    if (!result.ok) {
      showToast({ type: "error", message: result.message });
      return;
    }
    const saved = result.request;

    setRequests((prev) => [
      {
        id: saved?.id || Date.now(),
        type: "Comp-Off",
        range,
        reason: trimmedReason,
        status: saved?.status || "Pending",
      },
      ...prev.filter((item) => !String(item.id).startsWith("demo-")),
    ]);
    setCompOffFromDate("");
    setCompOffToDate("");
    setCompOffReason("");
    showToast({
      type: "success",
      title: "Comp-Off Submitted",
      message: "Comp-Off request submitted for approval.",
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Leave &amp; WFH
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {portalPolicyName
                ? `Active Policy: ${portalPolicyName}`
                : "Manage leave balances, work-from-home requests, and approvals."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {portalCalendar ? (
              <button
                type="button"
                onClick={() => setShowHolidayCalendar((v) => !v)}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300"
              >
                {showHolidayCalendar ? "Hide Holiday Calendar" : "Holiday Calendar"}
              </button>
            ) : null}
            {fromDate ? (
            <button
              type="button"
              onClick={async () => {
                const codeMap = {
                  "Casual Leave": "CL",
                  "Sick Leave": "SL",
                  "Earned Leave": "EL",
                  "Comp-Off": "CO",
                  "Loss of Pay": "LOP",
                };
                const res = await fetch("/api/leave/portal", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "preview",
                    leaveTypeCode: codeMap[leaveType] || "CL",
                    fromDate,
                    toDate: toDate || fromDate,
                  }),
                });
                const data = await res.json();
                setPreviewInfo(data);
              }}
              className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-300"
            >
              Preview Working Days
            </button>
          ) : null}
          </div>
        </div>

        {previewInfo ? (
          <div
            className={`mt-3 rounded-xl border px-4 py-2.5 text-xs ${
              previewInfo.valid
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
            }`}
          >
            <strong>Working Days: {previewInfo.days}</strong>
            {previewInfo.weeklyOffsHit > 0
              ? ` · ${previewInfo.weeklyOffsHit} weekly off(s) excluded`
              : ""}
            {previewInfo.holidaysHit?.length
              ? ` · Holidays: ${previewInfo.holidaysHit.join(", ")}`
              : ""}
            {!previewInfo.valid && previewInfo.errors?.length
              ? ` — ${previewInfo.errors.join(" ")}`
              : ""}
          </div>
        ) : null}

        {portalBalances.length > 0 ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {portalBalances.map((b) => (
              <div
                key={b.leaveTypeCode}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {b.leaveTypeName} ({b.leaveTypeCode})
                </p>
                <p className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {b.available} {b.unit} available
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Entitled: {b.entitlement} · Accrued: {b.accrued} · CF:{" "}
                  {b.carriedForward} · Used: {b.used} · Pending: {b.pending}
                </p>
              </div>
            ))}
          </div>
        ) : null}

        {portalCalendar && showHolidayCalendar ? (
          <div className="mt-6 space-y-3">
            {portalCalendars.length > 1 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Location:
                </span>
                <select
                  value={selectedCalendarId || portalCalendar.id}
                  onChange={(e) => setSelectedCalendarId(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                >
                  {portalCalendars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.location} ({c.year})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <MonthWiseHolidayCalendar
              calendar={
                portalCalendars.find((c) => c.id === selectedCalendarId) ||
                portalCalendar
              }
            />
          </div>
        ) : null}

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Casual Leave" value="8 / 12 days" />
          <StatCard label="Sick Leave" value="6 / 6 days" />
          <StatCard label="Earned Leave" value="15 days" />
          <StatCard label="Comp-Off" value="2 days" />
          <StatCard
            label="WFH Allowance"
            value={employee.workMode === "Remote" ? "Unlimited" : "4 / 8 days"}
            accent="text-emerald-600 dark:text-emerald-400"
          />
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950"
        >
          <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2 dark:text-white">
            Apply for Leave / WFH
          </h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Request Type
            </label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              className={INPUT_CLASS}
            >
              <option>Work From Home</option>
              <option>Casual Leave</option>
              <option>Sick Leave</option>
              <option>Earned Leave</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              From Date (DD/MM/YYYY)
            </label>
            <input
              type="text"
              placeholder="DD/MM/YYYY"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              To Date (Optional)
            </label>
            <input
              type="text"
              placeholder="DD/MM/YYYY"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Reason
            </label>
            <input
              type="text"
              placeholder="Brief reason..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Submit Request
            </button>
          </div>
        </form>

        <form
          onSubmit={handleCompOffSubmit}
          className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-950"
        >
          <h2 className="text-sm font-semibold text-slate-900 sm:col-span-3 dark:text-white">
            Apply for Comp-Off
          </h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              From Date (DD/MM/YYYY)
            </label>
            <input
              type="text"
              placeholder="DD/MM/YYYY"
              value={compOffFromDate}
              onChange={(e) => setCompOffFromDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              To Date (DD/MM/YYYY)
            </label>
            <input
              type="text"
              placeholder="DD/MM/YYYY"
              value={compOffToDate}
              onChange={(e) => setCompOffToDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Reason
            </label>
            <input
              type="text"
              placeholder="Reason for Comp-Off..."
              value={compOffReason}
              onChange={(e) => setCompOffReason(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Submit Comp-Off
            </button>
          </div>
        </form>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Dates</th>
                <th className="py-2.5 pr-4">Reason</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {requests.map((req) => (
                <tr key={req.id}>
                  <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                    {req.type}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {req.range}
                  </td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                    {req.reason}
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        req.status === "Approved"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                      }`}
                    >
                      {req.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

const OFFICE_GEO_FENCE = {
  name: "HQ Office Campus",
  lat: 19.076,
  lng: 72.8777,
  radiusMeters: 500,
};

function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

const SHIFT_ROSTER = [
  {
    day: "Monday – Friday",
    shift: "General Day Shift",
    timing: "09:30 AM – 06:30 PM",
    grace: "15 mins",
    status: "Active",
  },
  {
    day: "Saturday – Sunday",
    shift: "Weekly Off",
    timing: "—",
    grace: "—",
    status: "Week Off",
  },
];

export function AttendanceShiftsModule({ employee }) {
  const { showToast } = useToast();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [checkedInAt, setCheckedInAt] = useState(null);
  const [checkedOutAt, setCheckedOutAt] = useState(null);

  // Geo-tagging & Geo-fencing state
  const [geoLocation, setGeoLocation] = useState(null);
  const [isLocating, setIsLocating] = useState(false);

  // Selfie Check-In state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [selfieDataUrl, setSelfieDataUrl] = useState("");

  // Regularization state
  const [regDate, setRegDate] = useState("");
  const [regType, setRegType] = useState("Missed Check-In");
  const [regReason, setRegReason] = useState("");
  const [regularizations, setRegularizations] = useState([
    {
      id: "demo-reg-1",
      date: formatDateToDDMMYYYY(employee.startDate) || "03/12/2026",
      type: "Shift Sync",
      reason: "Initial shift onboarding sync",
      status: "Approved",
    },
  ]);

  useEffect(() => {
    let active = true;
    fetchSavedRequests("attendance").then((saved) => {
      if (!active || saved.length === 0) return;
      setRegularizations(
        saved.map((r) => ({
          id: r.id,
          date: r.dateRange || "—",
          type: r.requestType,
          reason: r.reason || r.title,
          status: r.status,
        }))
      );
    });
    return () => {
      active = false;
    };
  }, [employee?.email]);

  // Shift schedule state
  const [selectedShift, setSelectedShift] = useState(
    "General Day Shift (09:30 AM – 06:30 PM)"
  );

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }

  function handleCaptureGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      const fallback = {
        lat: OFFICE_GEO_FENCE.lat,
        lng: OFFICE_GEO_FENCE.lng,
        accuracy: 25,
        distanceMeters: 0,
        insideFence: true,
      };
      setGeoLocation(fallback);
      showToast({
        type: "info",
        title: "Geo-Tag Recorded",
        message: "Location tagged at HQ Office Campus (Inside Geo-Fence).",
      });
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        const distanceMeters = calculateDistanceMeters(
          lat,
          lng,
          OFFICE_GEO_FENCE.lat,
          OFFICE_GEO_FENCE.lng
        );
        const insideFence = distanceMeters <= OFFICE_GEO_FENCE.radiusMeters;
        setGeoLocation({
          lat,
          lng,
          accuracy: Math.round(pos.coords.accuracy || 20),
          distanceMeters,
          insideFence,
        });
        setIsLocating(false);
        showToast({
          type: insideFence ? "success" : "info",
          title: insideFence ? "Inside Geo-Fence" : "Outside Geo-Fence",
          message: `GPS captured (${lat}, ${lng}) — ${distanceMeters}m from HQ.`,
        });
      },
      () => {
        setIsLocating(false);
        showToast({
          type: "error",
          title: "Location Denied",
          message:
            "Browser blocked GPS access. Allow location or use Demo HQ Geo-Tag.",
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function handleUseDemoGeoTag() {
    setGeoLocation({
      lat: OFFICE_GEO_FENCE.lat,
      lng: OFFICE_GEO_FENCE.lng,
      accuracy: 15,
      distanceMeters: 0,
      insideFence: true,
    });
    showToast({
      type: "success",
      title: "Geo-Tag Captured",
      message: "Tagged inside HQ Office Geo-Fence (0m away).",
    });
  }

  async function handleStartCamera() {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      showToast({
        type: "error",
        message: "Camera not supported here. Use 'Upload Selfie' instead.",
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      showToast({
        type: "error",
        message: "Camera permission denied. Use 'Upload Selfie' instead.",
      });
    }
  }

  function handleTakeSelfie() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 320;
    canvas.height = video.videoHeight || 240;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    setSelfieDataUrl(dataUrl);
    stopCamera();
    showToast({
      type: "success",
      title: "Selfie Captured",
      message: "Selfie attached for check-in verification.",
    });
  }

  function handleUploadSelfie(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSelfieDataUrl(reader.result);
        showToast({
          type: "success",
          title: "Selfie Attached",
          message: "Selfie photo ready for check-in.",
        });
      }
    };
    reader.readAsDataURL(file);
  }

  function handleClockToggle() {
    if (!checkedInAt) {
      if (!geoLocation) {
        showToast({
          type: "error",
          title: "Geo-Tag Required",
          message: "Please capture your GPS Geo-Tag before clocking in.",
        });
        return;
      }
      if (!selfieDataUrl) {
        showToast({
          type: "error",
          title: "Selfie Required",
          message: "Please capture or upload a selfie before clocking in.",
        });
        return;
      }
      const nowTime = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      setCheckedInAt(nowTime);
      setCheckedOutAt(null);
      showToast({
        type: "success",
        title: "Selfie & Geo Check-In Complete",
        message: `Clocked in at ${nowTime} (${geoLocation.insideFence ? "Inside Geo-Fence" : `${employee.workMode} Remote`}).`,
      });
    } else if (!checkedOutAt) {
      const nowTime = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      setCheckedOutAt(nowTime);
      showToast({
        type: "info",
        title: "Checked Out",
        message: `Shift ended at ${nowTime}.`,
      });
    }
  }

  async function handleRegularizationSubmit(e) {
    e.preventDefault();
    if (!regDate.trim() || !regReason.trim()) {
      showToast({
        type: "error",
        message: "Please enter Date (DD/MM/YYYY) and Reason for regularization.",
      });
      return;
    }
    const trimmedDate = regDate.trim();
    const trimmedReason = regReason.trim();
    const result = await persistEmployeeRequest({
      ...buildEmployeePayload(employee),
      category: "attendance",
      requestType: regType,
      title: regType,
      dateRange: trimmedDate,
      reason: trimmedReason,
      status: "Pending",
    });
    if (!result.ok) {
      showToast({ type: "error", message: result.message });
      return;
    }
    const saved = result.request;

    setRegularizations((prev) => [
      {
        id: saved?.id || Date.now(),
        date: trimmedDate,
        type: regType,
        reason: trimmedReason,
        status: saved?.status || "Pending",
      },
      ...prev.filter((item) => !String(item.id).startsWith("demo-")),
    ]);
    setRegDate("");
    setRegReason("");
    showToast({
      type: "success",
      title: "Regularization Submitted",
      message: `${regType} regularization for ${trimmedDate} sent for approval.`,
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Attendance &amp; Shifts
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {selectedShift} &middot; {employee.workMode} &middot;{" "}
              {OFFICE_GEO_FENCE.name} ({OFFICE_GEO_FENCE.radiusMeters}m
              geo-fence)
            </p>
          </div>
          <button
            type="button"
            onClick={handleClockToggle}
            disabled={Boolean(checkedInAt && checkedOutAt)}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {!checkedInAt
              ? "Selfie & Geo Clock In"
              : !checkedOutAt
                ? "Clock Out"
                : "Shift Completed"}
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Today's Check-In"
            value={checkedInAt || "Not clocked in"}
            accent="text-emerald-600 dark:text-emerald-400"
          />
          <StatCard label="Today's Check-Out" value={checkedOutAt || "—"} />
          <StatCard
            label="Geo-Fence Status"
            value={
              geoLocation
                ? geoLocation.insideFence
                  ? `Inside (${geoLocation.distanceMeters}m)`
                  : `Outside (${geoLocation.distanceMeters}m)`
                : "Not Tagged"
            }
            accent={
              geoLocation?.insideFence
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-amber-600 dark:text-amber-400"
            }
          />
          <StatCard
            label="Selfie Verification"
            value={selfieDataUrl ? "Captured ✓" : "Pending"}
          />
        </div>

        {/* Geo-Tagging, Geo-Fencing & Selfie Check-In */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              1. Geo-Tagging &amp; Geo-Fencing
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Office Fence: {OFFICE_GEO_FENCE.lat}, {OFFICE_GEO_FENCE.lng}{" "}
              (Radius: {OFFICE_GEO_FENCE.radiusMeters}m)
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCaptureGps}
                disabled={isLocating}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isLocating ? "Locating..." : "Capture GPS Location"}
              </button>
              <button
                type="button"
                onClick={handleUseDemoGeoTag}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Use HQ Geo-Tag
              </button>
            </div>
            {geoLocation ? (
              <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
                <p className="font-mono text-slate-800 dark:text-slate-200">
                  Lat: {geoLocation.lat} &middot; Lng: {geoLocation.lng} (&plusmn;
                  {geoLocation.accuracy}m)
                </p>
                <p
                  className={`mt-1 font-semibold ${
                    geoLocation.insideFence
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {geoLocation.insideFence
                    ? `✓ Within ${OFFICE_GEO_FENCE.radiusMeters}m office geo-fence (${geoLocation.distanceMeters}m from HQ)`
                    : `Outside office geo-fence (${geoLocation.distanceMeters}m from HQ — ${employee.workMode} mode)`}
                </p>
              </div>
            ) : null}
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              2. Selfie Check-In
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Capture a live selfie or upload a check-in photo before clocking in.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {!cameraOpen ? (
                <button
                  type="button"
                  onClick={handleStartCamera}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Open Camera
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleTakeSelfie}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Capture Selfie
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    Cancel
                  </button>
                </>
              )}
              <label className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                Upload Selfie
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handleUploadSelfie}
                  className="hidden"
                />
              </label>
            </div>

            {cameraOpen ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-40 w-full rounded-xl bg-black object-cover"
              />
            ) : null}
            <canvas ref={canvasRef} className="hidden" />

            {selfieDataUrl && !cameraOpen ? (
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selfieDataUrl}
                  alt="Check-in selfie preview"
                  className="h-14 w-14 rounded-lg object-cover"
                />
                <div className="text-xs">
                  <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Selfie Verified
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    Attached to today&apos;s attendance record
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Shift Schedules */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Shift Schedules
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select and review your weekly shift roster.
            </p>
          </div>
          <select
            value={selectedShift}
            onChange={(e) => {
              setSelectedShift(e.target.value);
              showToast({
                type: "info",
                title: "Shift Updated",
                message: `Viewing ${e.target.value}`,
              });
            }}
            className={`${INPUT_CLASS} sm:w-80`}
          >
            <option>General Day Shift (09:30 AM – 06:30 PM)</option>
            <option>Morning Shift (07:00 AM – 04:00 PM)</option>
            <option>Evening Shift (02:00 PM – 11:00 PM)</option>
          </select>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4">Days</th>
                <th className="py-2.5 pr-4">Shift Name</th>
                <th className="py-2.5 pr-4">Timings</th>
                <th className="py-2.5 pr-4">Grace Period</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {SHIFT_ROSTER.map((row) => (
                <tr key={row.day}>
                  <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                    {row.day}
                  </td>
                  <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">
                    {row.shift}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {row.timing}
                  </td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                    {row.grace}
                  </td>
                  <td className="py-3">
                    <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Attendance Regularization */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Attendance Regularization
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Request correction for missed punches, GPS mismatches, or shift
          adjustments.
        </p>

        <form
          onSubmit={handleRegularizationSubmit}
          className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-950"
        >
          <input
            type="text"
            placeholder="Date (DD/MM/YYYY)"
            value={regDate}
            onChange={(e) => setRegDate(e.target.value)}
            className={INPUT_CLASS}
          />
          <select
            value={regType}
            onChange={(e) => setRegType(e.target.value)}
            className={INPUT_CLASS}
          >
            <option>Missed Check-In</option>
            <option>Missed Check-Out</option>
            <option>Geo-Fence Exception</option>
            <option>Shift Correction</option>
          </select>
          <input
            type="text"
            placeholder="Reason for regularization..."
            value={regReason}
            onChange={(e) => setRegReason(e.target.value)}
            className={INPUT_CLASS}
          />
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Submit Regularization Request
            </button>
          </div>
        </form>

        <div className="mt-4 space-y-2">
          {regularizations.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm dark:border-slate-800"
            >
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {r.type} &mdash;{" "}
                  <span className="font-mono text-xs">{r.date}</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {r.reason}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  r.status === "Approved"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                }`}
              >
                {r.status}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function PayrollTaxModule({ employee }) {
  const { showToast } = useToast();
  const [payroll, setPayroll] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/payroll", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.payrolls) && data.payrolls[0]) {
          setPayroll(data.payrolls[0]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [employee?.email]);

  const annualCtc = payroll?.annualCtc ?? 1056000;
  const taxRegime = payroll?.taxRegime || "New Regime";
  const basicMonthly = payroll?.basicMonthly ?? 35200;
  const hraMonthly = payroll?.hraMonthly ?? 17600;
  const specialMonthly = payroll?.specialAllowanceMonthly ?? 35200;
  const pfMonthly = payroll?.pfMonthly ?? 1800;
  const ptMonthly = payroll?.professionalTaxMonthly ?? 200;
  const tdsMonthly = payroll?.tdsMonthly ?? 4500;
  const netMonthly = payroll?.netMonthly ?? 81500;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Payroll &amp; Tax
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Salary structure, tax regime, and monthly payslips for{" "}
            {employee.firstName} {employee.lastName}.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            showToast({
              type: "success",
              title: "Payslip Ready",
              message: `Payslip summary for ${employee.employeeCode}: Net Monthly ₹${netMonthly.toLocaleString("en-IN")}.`,
            })
          }
          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
        >
          Download Latest Payslip
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Annual CTC"
          value={`₹${annualCtc.toLocaleString("en-IN")}`}
        />
        <StatCard label="Tax Regime" value={taxRegime} />
        <StatCard
          label="Net Monthly Pay"
          value={`₹${netMonthly.toLocaleString("en-IN")}`}
          accent="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="Payroll Status"
          value={payroll ? "Admin Configured" : "Standard Default"}
          accent="text-emerald-600 dark:text-emerald-400"
        />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Monthly Earnings Components
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li className="flex justify-between">
              <span>Basic Salary ({payroll?.basicPercent ?? 40}%)</span>
              <span className="font-semibold">
                ₹{basicMonthly.toLocaleString("en-IN")}
              </span>
            </li>
            <li className="flex justify-between">
              <span>House Rent Allowance ({payroll?.hraPercent ?? 20}%)</span>
              <span className="font-semibold">
                ₹{hraMonthly.toLocaleString("en-IN")}
              </span>
            </li>
            <li className="flex justify-between">
              <span>Special &amp; Conveyance Allowance</span>
              <span className="font-semibold">
                ₹{specialMonthly.toLocaleString("en-IN")}
              </span>
            </li>
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Statutory &amp; Tax Deductions (Monthly)
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li className="flex justify-between">
              <span>Provident Fund (EPF)</span>
              <span className="font-semibold">
                ₹{pfMonthly.toLocaleString("en-IN")}
              </span>
            </li>
            <li className="flex justify-between">
              <span>Professional Tax</span>
              <span className="font-semibold">
                ₹{ptMonthly.toLocaleString("en-IN")}
              </span>
            </li>
            <li className="flex justify-between">
              <span>TDS / Income Tax</span>
              <span className="font-semibold">
                ₹{tdsMonthly.toLocaleString("en-IN")}
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export function BankDependentsModule({ employee }) {
  const { showToast } = useToast();
  const [bankName, setBankName] = useState("HDFC Bank");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [dependents, setDependents] = useState(() =>
    employee.emergencyContactName
      ? [
          {
            id: 1,
            name: employee.emergencyContactName,
            relation: "Emergency Nominee",
            phone: employee.emergencyContactPhone || "—",
          },
        ]
      : []
  );
  const [depName, setDepName] = useState("");
  const [depRelation, setDepRelation] = useState("Spouse");

  function handleSaveBank(e) {
    e.preventDefault();
    if (!accountNumber.trim() || !ifscCode.trim()) {
      showToast({
        type: "error",
        message: "Please enter Account Number and IFSC Code.",
      });
      return;
    }
    showToast({
      type: "success",
      title: "Bank Details Saved",
      message: `${bankName} account ending in ${accountNumber.slice(-4)} updated.`,
    });
  }

  function handleAddDependent(e) {
    e.preventDefault();
    if (!depName.trim()) {
      showToast({ type: "error", message: "Please enter dependent name." });
      return;
    }
    setDependents((prev) => [
      ...prev,
      { id: Date.now(), name: depName.trim(), relation: depRelation, phone: "—" },
    ]);
    setDepName("");
    showToast({
      type: "success",
      title: "Dependent Added",
      message: `${depName.trim()} added to dependents & insurance list.`,
    });
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        Bank &amp; Dependents
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Direct deposit bank details and family/nominee records for insurance.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSaveBank}
          className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Salary Bank Account
          </h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Bank Name
            </label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Account Number
            </label>
            <input
              type="text"
              placeholder="Enter bank account number"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              IFSC / Routing Code
            </label>
            <input
              type="text"
              placeholder="e.g. HDFC0001234"
              value={ifscCode}
              onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
              className={INPUT_CLASS}
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            Save Bank Details
          </button>
        </form>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Dependents &amp; Nominees
          </h2>
          <form onSubmit={handleAddDependent} className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Dependent full name"
              value={depName}
              onChange={(e) => setDepName(e.target.value)}
              className={`${INPUT_CLASS} flex-1`}
            />
            <select
              value={depRelation}
              onChange={(e) => setDepRelation(e.target.value)}
              className={`${INPUT_CLASS} w-32`}
            >
              <option>Spouse</option>
              <option>Parent</option>
              <option>Child</option>
              <option>Sibling</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-emerald-600"
            >
              Add
            </button>
          </form>

          {dependents.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No dependents added yet.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {dependents.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <span className="font-medium text-slate-900 dark:text-white">
                    {d.name}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {d.relation}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export function TravelExpensesModule({ employee }) {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState("requisitions"); // "claims" | "requisitions"

  // Reimbursement Claims & Receipt Upload state
  const [category, setCategory] = useState("Travel");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [receiptName, setReceiptName] = useState("");
  const [claims, setClaims] = useState([
    {
      id: "EXP-101",
      category: "Travel",
      amount: "1,250",
      description: "Client visit commute",
      receiptName: "cab_receipt.pdf",
      policyCheck: "Within Policy",
      status: "Approved",
    },
  ]);

  // Travel Requisitions state
  const [destinationCity, setDestinationCity] = useState("");
  const [travelFromDate, setTravelFromDate] = useState("");
  const [travelToDate, setTravelToDate] = useState("");
  const [travelMode, setTravelMode] = useState("Flight");
  const [estCost, setEstCost] = useState("");
  const [businessPurpose, setBusinessPurpose] = useState("");
  const [requisitions, setRequisitions] = useState([
    {
      id: "TRV-301",
      destination: "Bengaluru, KA",
      dateRange: "19/12/2026 – 21/12/2026",
      mode: "Flight",
      purpose: "Q4 Client Architecture Review",
      estCost: "12,500",
      status: "Approved",
    },
  ]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchSavedRequests("expense"),
      fetchSavedRequests("travel"),
    ]).then(([savedExpenses, savedTravel]) => {
      if (!active) return;
      if (savedExpenses.length > 0) {
        setClaims(
          savedExpenses.map((r, idx) => ({
            id: `EXP-${100 + savedExpenses.length - idx}`,
            category: r.requestType,
            amount: r.amount || "0",
            description: r.title,
            receiptName: r.metadata?.receiptName || "No receipt attached",
            policyCheck: r.metadata?.policyCheck || "Within Policy",
            status: r.status,
          }))
        );
      }
      if (savedTravel.length > 0) {
        setRequisitions(
          savedTravel.map((r, idx) => ({
            id: `TRV-${300 + savedTravel.length - idx}`,
            destination: r.title,
            dateRange: r.dateRange || "—",
            mode: r.metadata?.travelMode || "Flight",
            purpose: r.reason || "Business travel",
            estCost: r.amount || "0",
            status: r.status,
          }))
        );
      }
    });
    return () => {
      active = false;
    };
  }, [employee?.email]);

  async function handleAddClaim(e) {
    e.preventDefault();
    const numericAmount = Number(amount.replace(/,/g, "").trim());
    if (!amount.trim() || Number.isNaN(numericAmount) || numericAmount <= 0 || !description.trim()) {
      showToast({
        type: "error",
        message: "Please enter a valid amount and description.",
      });
      return;
    }

    const policyCheck =
      numericAmount <= 5000 ? "Within Policy" : "Manager Approval Needed";
    const formattedAmount = numericAmount.toLocaleString("en-IN");
    const nextStatus =
      numericAmount <= 5000 ? "Policy Passed" : "Pending Approval";
    const nextId = `EXP-${100 + claims.length + 1}`;

    const result = await persistEmployeeRequest({
      ...buildEmployeePayload(employee),
      category: "expense",
      requestType: category,
      title: description.trim(),
      amount: formattedAmount,
      reason: description.trim(),
      metadata: {
        receiptName: receiptName || "No receipt attached",
        policyCheck,
      },
      status: nextStatus,
    });
    if (!result.ok) {
      showToast({ type: "error", message: result.message });
      return;
    }
    const saved = result.request;

    setClaims((prev) => [
      {
        id: nextId,
        category,
        amount: formattedAmount,
        description: description.trim(),
        receiptName: receiptName || "No receipt attached",
        policyCheck,
        status: saved?.status || nextStatus,
      },
      ...prev.filter((item) => item.id !== "EXP-101"),
    ]);
    setAmount("");
    setDescription("");
    setReceiptName("");
    showToast({
      type: "success",
      title: "Claim Submitted",
      message: `${nextId} (${policyCheck}) submitted for reimbursement.`,
    });
  }

  async function handleAddRequisition(e) {
    e.preventDefault();
    if (
      !destinationCity.trim() ||
      !travelFromDate.trim() ||
      !travelToDate.trim() ||
      !estCost.trim() ||
      !businessPurpose.trim()
    ) {
      showToast({
        type: "error",
        message:
          "Please fill Destination city, From/To dates, Est. Cost, and Business purpose.",
      });
      return;
    }

    const nextId = `TRV-${300 + requisitions.length + 1}`;
    const formattedCost = Number(estCost.replace(/,/g, "").trim());
    const costDisplay = Number.isNaN(formattedCost)
      ? estCost.trim()
      : formattedCost.toLocaleString("en-IN");
    const dateRange = `${travelFromDate.trim()} – ${travelToDate.trim()}`;

    const result = await persistEmployeeRequest({
      ...buildEmployeePayload(employee),
      category: "travel",
      requestType: "Travel Requisition",
      title: destinationCity.trim(),
      dateRange,
      amount: costDisplay,
      reason: businessPurpose.trim(),
      metadata: {
        travelMode,
      },
      status: "Pending",
    });
    if (!result.ok) {
      showToast({ type: "error", message: result.message });
      return;
    }
    const saved = result.request;

    setRequisitions((prev) => [
      {
        id: nextId,
        destination: destinationCity.trim(),
        dateRange,
        mode: travelMode,
        purpose: businessPurpose.trim(),
        estCost: costDisplay,
        status: saved?.status || "Pending",
      },
      ...prev.filter((item) => item.id !== "TRV-301"),
    ]);
    setDestinationCity("");
    setTravelFromDate("");
    setTravelToDate("");
    setEstCost("");
    setBusinessPurpose("");
    showToast({
      type: "success",
      title: "Requisition Submitted",
      message: `${nextId} for ${destinationCity.trim()} submitted for approval.`,
    });
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <span className="inline-flex items-center rounded-full bg-sky-50 px-3 py-1 text-[11px] font-bold tracking-wider text-sky-700 uppercase dark:bg-sky-950/70 dark:text-sky-300">
        EXPENSES &amp; TRAVEL
      </span>

      <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
        Travel Requisitions, Receipts &amp; Policy-Checked Claims
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Request travel approvals, upload receipts, and submit reimbursements with
        automated policy checks.
      </p>

      {/* Sub-tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-100 pb-5 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setSubTab("claims")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            subTab === "claims"
              ? "bg-indigo-600 text-white shadow-sm"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          }`}
        >
          Reimbursement Claims &amp; Receipt Upload
        </button>
        <button
          type="button"
          onClick={() => setSubTab("requisitions")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            subTab === "requisitions"
              ? "bg-indigo-600 text-white shadow-sm"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          }`}
        >
          Travel Requisitions
        </button>
      </div>

      {subTab === "requisitions" ? (
        <>
          <form onSubmit={handleAddRequisition} className="mt-6 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input
                type="text"
                placeholder="Destination city"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                className={INPUT_CLASS}
              />
              <DateOfBirthInput
                id="travelFromDate"
                name="travelFromDate"
                allowFuture
                value={travelFromDate}
                onValueChange={setTravelFromDate}
                className={INPUT_CLASS}
              />
              <DateOfBirthInput
                id="travelToDate"
                name="travelToDate"
                allowFuture
                value={travelToDate}
                onValueChange={setTravelToDate}
                className={INPUT_CLASS}
              />
              <select
                value={travelMode}
                onChange={(e) => setTravelMode(e.target.value)}
                className={INPUT_CLASS}
              >
                <option>Flight</option>
                <option>Train</option>
                <option>Cab / Car</option>
                <option>Bus</option>
              </select>
              <input
                type="text"
                placeholder="Est. Cost (₹)"
                value={estCost}
                onChange={(e) => setEstCost(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                placeholder="Business purpose for travel..."
                value={businessPurpose}
                onChange={(e) => setBusinessPurpose(e.target.value)}
                className={`${INPUT_CLASS} flex-1`}
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                Submit Requisition
              </button>
            </div>
          </form>

          <div className="mt-6 space-y-3">
            {requisitions.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-sm dark:border-slate-800 dark:bg-slate-950"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    <span className="mr-2 font-mono text-xs text-indigo-600 dark:text-indigo-400">
                      {r.id}
                    </span>
                    {r.destination}{" "}
                    <span className="font-normal text-slate-500 dark:text-slate-400">
                      &bull; {r.dateRange} ({r.mode})
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {r.purpose} &mdash; Est: ₹{r.estCost}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    r.status === "Approved"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                  }`}
                >
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <form
            onSubmit={handleAddClaim}
            className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950"
          >
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={INPUT_CLASS}
            >
              <option>Travel</option>
              <option>Meals</option>
              <option>Lodging</option>
              <option>Internet &amp; WFH</option>
              <option>Equipment</option>
            </select>
            <input
              type="text"
              placeholder="Amount in ₹ (e.g. 1500)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={INPUT_CLASS}
            />
            <input
              type="text"
              placeholder="Expense description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={INPUT_CLASS}
            />
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              <span className="truncate">
                {receiptName ? `Receipt: ${receiptName}` : "Upload Receipt (PDF / Image)"}
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setReceiptName(e.target.files?.[0]?.name || "")}
                className="hidden"
              />
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Submit Claim
              </button>
            </div>
          </form>

          <div className="mt-6 space-y-3">
            {claims.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-sm dark:border-slate-800 dark:bg-slate-950"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    <span className="mr-2 font-mono text-xs text-indigo-600 dark:text-indigo-400">
                      {c.id}
                    </span>
                    {c.category} &mdash; ₹{c.amount}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {c.description} &middot; {c.receiptName} &middot;{" "}
                    <span className="font-medium text-indigo-600 dark:text-indigo-400">
                      {c.policyCheck}
                    </span>
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    c.status === "Approved" || c.status === "Policy Passed"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                  }`}
                >
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function PerformanceOkrsModule({ employee }) {
  const { showToast } = useToast();
  const [goals, setGoals] = useState([
    {
      id: 1,
      title: `Complete ${employee.department} onboarding milestones`,
      progress: 100,
    },
    {
      id: 2,
      title: "Deliver Q4 sprint & quality KPIs",
      progress: 65,
    },
  ]);
  const [newGoal, setNewGoal] = useState("");

  function handleAddGoal(e) {
    e.preventDefault();
    if (!newGoal.trim()) return;
    setGoals((prev) => [
      ...prev,
      { id: Date.now(), title: newGoal.trim(), progress: 0 },
    ]);
    setNewGoal("");
    showToast({
      type: "success",
      title: "OKR Added",
      message: "New objective added to your performance tracker.",
    });
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        Performance &amp; OKRs
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Quarterly objectives, key results, and review progress for{" "}
        {employee.firstName}.
      </p>

      <form onSubmit={handleAddGoal} className="mt-6 flex gap-2">
        <input
          type="text"
          placeholder="Add a new objective..."
          value={newGoal}
          onChange={(e) => setNewGoal(e.target.value)}
          className={INPUT_CLASS}
        />
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          + Add OKR
        </button>
      </form>

      <div className="mt-6 space-y-3">
        {goals.map((g) => (
          <div
            key={g.id}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-900 dark:text-white">
                {g.title}
              </span>
              <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {g.progress}%
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${g.progress}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function LmsComplianceModule() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState([
    { id: 1, title: "Information Security & Data Privacy", done: true },
    { id: 2, title: "Employee Code of Conduct", done: true },
    { id: 3, title: "Workplace Safety & POSH Compliance", done: false },
  ]);

  function toggleCourse(id) {
    setCourses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c))
    );
    showToast({
      type: "success",
      title: "Training Updated",
      message: "Compliance course status updated.",
    });
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        LMS &amp; Compliance
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Mandatory onboarding trainings and annual compliance certifications.
      </p>

      <div className="mt-6 space-y-3">
        {courses.map((c) => (
          <div
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {c.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {c.done ? "Completed" : "Required — Action Needed"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleCourse(c.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                c.done
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {c.done ? "Completed ✓" : "Mark Complete"}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function RewardsPulseModule({ allEmployees }) {
  const { showToast } = useToast();
  const [recipient, setRecipient] = useState(
    allEmployees[0] ? `${allEmployees[0].firstName} ${allEmployees[0].lastName}` : ""
  );
  const [note, setNote] = useState("");
  const [kudos, setKudos] = useState([
    {
      id: 1,
      to: "Team",
      badge: "Welcome Star",
      note: "Welcome aboard to the organization!",
    },
  ]);

  function handleSendKudos(e) {
    e.preventDefault();
    if (!note.trim()) return;
    setKudos((prev) => [
      { id: Date.now(), to: recipient || "Team", badge: "Star Performer", note: note.trim() },
      ...prev,
    ]);
    setNote("");
    showToast({
      type: "success",
      title: "Kudos Sent",
      message: `Recognition sent to ${recipient || "Team"}!`,
    });
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        Rewards &amp; Pulse
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Peer recognition, appreciation badges, and team pulse check-ins.
      </p>

      <form
        onSubmit={handleSendKudos}
        className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950"
      >
        <select
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          className={INPUT_CLASS}
        >
          {allEmployees.map((emp) => {
            const name = `${emp.firstName} ${emp.lastName}`;
            return (
              <option key={emp.id} value={name}>
                {name} ({emp.department})
              </option>
            );
          })}
        </select>
        <input
          type="text"
          placeholder="Write an appreciation message..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className={INPUT_CLASS}
        />
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Send Kudos
          </button>
        </div>
      </form>

      <div className="mt-6 space-y-2">
        {kudos.map((k) => (
          <div
            key={k.id}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm dark:border-slate-800"
          >
            <p className="font-semibold text-slate-900 dark:text-white">
              {k.badge} &rarr; {k.to}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {k.note}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function SupportDeskModule({ employee }) {
  const { showToast } = useToast();
  const [desk, setDesk] = useState("IT Desk");
  const [subject, setSubject] = useState("");
  const [tickets, setTickets] = useState([
    {
      id: "TKT-101",
      desk: "IT Desk",
      subject: "Work email & portal access provisioned",
      status: "Resolved",
    },
  ]);

  useEffect(() => {
    let active = true;
    fetchSavedRequests("helpdesk").then((saved) => {
      if (!active || saved.length === 0) return;
      setTickets(
        saved.map((r, idx) => ({
          id: `TKT-${100 + saved.length - idx}`,
          desk: r.requestType,
          subject: r.title,
          status: r.status,
        }))
      );
    });
    return () => {
      active = false;
    };
  }, [employee?.email]);

  async function handleCreateTicket(e) {
    e.preventDefault();
    if (!subject.trim()) {
      showToast({ type: "error", message: "Please enter a ticket subject." });
      return;
    }
    const id = `TKT-${100 + tickets.length + 1}`;
    const trimmedSubject = subject.trim();
    const result = await persistEmployeeRequest({
      ...buildEmployeePayload(employee),
      category: "helpdesk",
      requestType: desk,
      title: trimmedSubject,
      reason: trimmedSubject,
      metadata: { desk },
      status: "Open",
    });
    if (!result.ok) {
      showToast({ type: "error", message: result.message });
      return;
    }
    const saved = result.request;

    setTickets((prev) => [
      {
        id,
        desk,
        subject: trimmedSubject,
        status: saved?.status || "Open",
      },
      ...prev.filter((item) => item.id !== "TKT-101"),
    ]);
    setSubject("");
    showToast({
      type: "success",
      title: "Ticket Created",
      message: `${id} assigned to ${desk}.`,
    });
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        HR / IT / Finance Desk
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Raise support tickets for HR queries, IT hardware/access, or Finance.
      </p>

      <form
        onSubmit={handleCreateTicket}
        className="mt-6 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
      >
        <select
          value={desk}
          onChange={(e) => setDesk(e.target.value)}
          className={`${INPUT_CLASS} sm:w-40`}
        >
          <option>HR Desk</option>
          <option>IT Desk</option>
          <option>Finance Desk</option>
        </select>
        <input
          type="text"
          placeholder="Describe your request or issue..."
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className={`${INPUT_CLASS} flex-1`}
        />
        <button
          type="submit"
          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          Raise Ticket
        </button>
      </form>

      <div className="mt-6 space-y-2">
        {tickets.map((t) => (
          <div
            key={t.id}
            className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm dark:border-slate-800"
          >
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                <span className="mr-2 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  {t.id}
                </span>
                {t.subject}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.desk}
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {t.status}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
