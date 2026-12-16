import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getSessionUser } from "@/lib/auth";

export const metadata = {
  title: "Login | StaffPortal",
  description: "Sign in to StaffPortal or sign up as a new employee.",
};

export default async function HomePage() {
  const currentUser = await getSessionUser();
  if (currentUser) {
    redirect("/welcome");
  }

  return (
    <div>
      <div className="mx-auto flex max-w-6xl justify-end px-4 pt-5 sm:px-6 lg:px-8">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 shadow-xs transition hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          </svg>
          Admin Portal / Login
        </Link>
      </div>

      <div className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Sign in to your account
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Enter your registered email and password to access your account.
          </p>
        </div>

        <LoginForm />
      </div>
    </div>
  );
}
