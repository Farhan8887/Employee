"use client";

import { useRef } from "react";
import { formatDateToDDMMYYYY, formatDateToIso } from "@/lib/validation";

function formatTypedDob(rawValue, previousValue) {
  // Allow user to backspace over slashes cleanly
  if (rawValue.length < previousValue.length) {
    return rawValue.replace(/[^\d/]/g, "").slice(0, 10);
  }

  const digits = rawValue.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export default function DateOfBirthInput({
  id = "dateOfBirth",
  name = "dateOfBirth",
  value = "",
  onValueChange,
  onBlur,
  allowFuture = false,
  className = "",
  ...props
}) {
  const pickerRef = useRef(null);
  const isoValue = formatDateToIso(value);
  const todayIso = new Date().toLocaleDateString("en-CA");

  function handleTextChange(e) {
    const formatted = formatTypedDob(e.target.value, value);
    onValueChange(formatted);
  }

  function handleCalendarChange(e) {
    const nextIso = e.target.value;
    if (!nextIso) {
      onValueChange("");
      return;
    }
    onValueChange(formatDateToDDMMYYYY(nextIso));
  }

  function handleOpenCalendar() {
    if (pickerRef.current?.showPicker) {
      try {
        pickerRef.current.showPicker();
      } catch {
        pickerRef.current.focus();
      }
    }
  }

  return (
    <div className="relative">
      <input
        {...props}
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        maxLength={10}
        placeholder="DD/MM/YYYY"
        value={value}
        onChange={handleTextChange}
        onBlur={onBlur}
        className={`${className} pr-11`}
      />

      <div className="absolute inset-y-0 right-1.5 my-1.5 flex items-center">
        <button
          type="button"
          onClick={handleOpenCalendar}
          aria-label="Open date of birth calendar"
          className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <input
            ref={pickerRef}
            type="date"
            tabIndex={-1}
            min="1900-01-01"
            max={allowFuture ? undefined : todayIso}
            value={isoValue}
            onChange={handleCalendarChange}
            aria-label="Select date from calendar"
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </button>
      </div>
    </div>
  );
}
