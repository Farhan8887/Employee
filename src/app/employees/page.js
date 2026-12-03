import Link from "next/link";
import { connection } from "next/server";
import EmployeeDirectory from "@/components/EmployeeDirectory";
import { listEmployees } from "@/lib/employees";

export const metadata = {
  title: "Employee Directory | Employee Registration Portal",
};

export default async function EmployeesPage() {
  await connection();

  let employees = [];
  let dbError = "";

  try {
    employees = await listEmployees();
  } catch (error) {
    console.error("Failed to fetch employees from MongoDB:", error);
    dbError =
      "Unable to connect to MongoDB. Check MONGODB_URI in .env.local and your cluster network access.";
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            Stored Records
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Employee Directory
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Browse, search, and inspect employee profiles stored in MongoDB.
          </p>
        </div>

        <Link
          href="/register"
          className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          + Register Employee
        </Link>
      </div>

      {dbError ? (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {dbError}
        </div>
      ) : null}

      <EmployeeDirectory initialEmployees={employees} />
    </div>
  );
}
