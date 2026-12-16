"use client";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function MonthWiseHolidayCalendar({ calendar }) {
  if (!calendar) return null;

  const holidays = Array.isArray(calendar.holidays) ? calendar.holidays : [];
  const byMonth = MONTH_NAMES.map((monthName, idx) => {
    const monthNum = String(idx + 1).padStart(2, "0");
    const items = holidays
      .filter((h) => (h.date || "").slice(5, 7) === monthNum)
      .sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    return { monthName, monthNum, items };
  });

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {calendar.name || `${calendar.year} Holiday Calendar`}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Location: {calendar.location || "All Locations"} &middot; Weekly
            Offs: Sun, Sat &middot; Optional Quota:{" "}
            {calendar.optionalQuota ?? 2}
          </p>
        </div>
        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          {holidays.length} Holidays ({calendar.year})
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {byMonth.map(({ monthName, items }) => (
          <div
            key={monthName}
            className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {monthName}
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                {items.length}
              </span>
            </div>

            {items.length === 0 ? (
              <p className="mt-2 text-[11px] text-slate-400">No holidays</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {items.map((h) => (
                  <li
                    key={h.id || `${h.date}-${h.name}`}
                    className="flex items-center justify-between gap-1.5 text-[11px]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        {h.name}
                      </p>
                      <p className="font-mono text-[10px] text-slate-500">
                        {h.date}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                        h.type === "optional"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                          : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                      }`}
                    >
                      {h.type || "mandatory"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
