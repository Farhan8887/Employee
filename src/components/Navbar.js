"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ThemeToggle from "./ThemeToggle";
import { useToast } from "./ToastProvider";

export default function Navbar({ currentUser = null }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      showToast({
        type: "info",
        title: "Signed Out",
        message: "You have been signed out.",
      });
      router.push("/");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          href={
            currentUser
              ? currentUser.status === "Active"
                ? "/dashboard"
                : "/welcome"
              : "/"
          }
          className="flex items-center gap-3"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-xs">
            ER
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Employee Registration
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Employee Onboarding &amp; Directory
            </p>
          </div>
        </Link>

        <nav
          aria-label="Primary Navigation"
          className="flex flex-wrap items-center gap-2"
        >
          {currentUser ? (
            <div className="flex items-center gap-2">
              <div
                title={currentUser.email}
                className="flex items-center gap-2 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <span>{currentUser.name}</span>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    currentUser.status === "Active"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                  }`}
                >
                  {currentUser.status || "Registered"}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {isLoggingOut ? "Signing out..." : "Sign Out"}
              </button>
            </div>
          ) : null}

          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
