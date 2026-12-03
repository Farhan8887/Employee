import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import CopyJwtButton from "@/components/CopyJwtButton";
import { getSessionToken, getSessionUser } from "@/lib/auth";
import { getAccountStatusByEmail } from "@/lib/users";

export const metadata = {
  title: "Welcome | Employee Registration",
  description: "Authenticated employee welcome page and JWT session token.",
};

export default async function WelcomePage() {
  await connection();

  const sessionUser = await getSessionUser();
  const jwtToken = await getSessionToken();

  if (!sessionUser || !jwtToken) {
    redirect("/");
  }

  const liveStatus = await getAccountStatusByEmail(sessionUser.email);
  const currentUser = {
    ...sessionUser,
    ...(liveStatus || {}),
  };
  const status = currentUser.status || "Registered";
  const isActive = status === "Active";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 dark:border-slate-800 dark:bg-slate-900">
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
            isActive
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
          }`}
        >
          Authenticated Session &middot; {status}
        </span>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Welcome, {currentUser.name}
          </h1>
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
              isActive
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
            }`}
          >
            {status}
          </span>
        </div>

        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Signed in as{" "}
          <span className="font-medium text-slate-900 dark:text-slate-200">
            {currentUser.email}
          </span>
          {currentUser.employeeCode ? (
            <>
              {" "}
              &middot; Employee Code{" "}
              <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                {currentUser.employeeCode}
              </span>
            </>
          ) : null}
          {currentUser.department ? ` · ${currentUser.department}` : ""}
        </p>

        {!isActive ? (
          <>
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    JWT Token
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    HS256 signed session token issued on login.
                  </p>
                </div>
                <CopyJwtButton token={jwtToken} />
              </div>

              <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs break-all whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-emerald-300">
                {jwtToken}
              </pre>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                Register Yourself
              </Link>
            </div>
          </>
        ) : (
          <div className="mt-8 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
              Your employee profile registration is complete and your account is
              now <strong>Active</strong>.
            </div>
            <Link
              href="/dashboard"
              className="inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              Open Dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
