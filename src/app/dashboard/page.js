import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getEmployeeProfileByEmail } from "@/lib/users";

export const metadata = {
  title: "Dashboard | Employee Registration",
  description: "Employee onboarding dashboard and profile summary.",
};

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

export default async function DashboardPage() {
  await connection();

  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    redirect("/");
  }

  const employee = await getEmployeeProfileByEmail(sessionUser.email);
  if (!employee) {
    redirect("/welcome");
  }

  const fullName = `${employee.firstName} ${employee.lastName}`.trim();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                {employee.status || "Active"}
              </span>
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 font-mono text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {employee.employeeCode}
              </span>
            </div>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {employee.jobTitle} &middot; {employee.department} &middot;{" "}
              {employee.email}
            </p>
          </div>

          <Link
            href="/register"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            + Register Another Employee
          </Link>
        </div>

        {/* Summary KPIs */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Account Status
            </p>
            <p className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {employee.status || "Active"}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Employee Code
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
              {employee.employeeCode}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Department
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {employee.department}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Work Arrangement
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {employee.workMode} &middot; {employee.employmentType}
            </p>
          </div>
        </div>
      </section>

      {/* Profile Sections */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Personal Information
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <DetailRow label="Full Name" value={fullName} />
            <DetailRow
              label="Email Address"
              value={`${employee.email}${employee.emailVerified ? " (Verified)" : ""}`}
            />
            <DetailRow label="Phone Number" value={employee.phone} />
            <DetailRow label="Gender" value={employee.gender} />
            <DetailRow
              label="Age"
              value={employee.age ? `${employee.age} years` : "—"}
            />
            <DetailRow label="Date of Birth" value={employee.dateOfBirth} />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Role &amp; Employment Details
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <DetailRow label="Employee Code" value={employee.employeeCode} />
            <DetailRow label="Department" value={employee.department} />
            <DetailRow label="Job Title" value={employee.jobTitle} />
            <DetailRow label="Employment Type" value={employee.employmentType} />
            <DetailRow label="Work Mode" value={employee.workMode} />
            <DetailRow label="Start Date" value={employee.startDate} />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Address &amp; Emergency Contact
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <DetailRow label="Street Address" value={employee.address} />
            <DetailRow label="City" value={employee.city} />
            <DetailRow label="Country" value={employee.country} />
            <DetailRow
              label="Emergency Contact Name"
              value={employee.emergencyContactName}
            />
            <DetailRow
              label="Emergency Contact Phone"
              value={employee.emergencyContactPhone}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
