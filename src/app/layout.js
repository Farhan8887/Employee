import Link from "next/link";
import Navbar from "@/components/Navbar";
import { ToastProvider } from "@/components/ToastProvider";
import { getSessionUser } from "@/lib/auth";
import { getAccountStatusByEmail } from "@/lib/users";
import "./globals.css";

export const metadata = {
  title: "Employee Registration Portal",
  description:
    "Register employees and store their personal, employment, and emergency contact information in a database.",
};

const THEME_INIT_SCRIPT = `
(() => {
  try {
    const saved = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = saved ? saved === "dark" : prefersDark;
    document.documentElement.classList.toggle("dark", isDark);
  } catch {}
})();
`;

export default async function RootLayout({ children }) {
  const sessionUser = await getSessionUser();
  const liveStatus = sessionUser
    ? await getAccountStatusByEmail(sessionUser.email)
    : null;
  const currentUser = sessionUser
    ? {
        ...sessionUser,
        ...(liveStatus || {}),
      }
    : null;

  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
        <ToastProvider>
          <Navbar currentUser={currentUser} />
          <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white/80 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
            <span>
              Employee Registration Portal &middot; MongoDB Database Storage
            </span>
            <div className="flex items-center gap-4">
              <Link
                href="/register"
                className="hover:text-slate-900 dark:hover:text-slate-200"
              >
                Register Employee
              </Link>
            </div>
          </div>
        </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
