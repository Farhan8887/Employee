import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getSessionUser } from "@/lib/auth";

export const metadata = {
  title: "Sign Up | Employee Registration",
  description: "Create a user account to sign in to Employee Registration.",
};

export default async function SignUpPage() {
  const currentUser = await getSessionUser();
  if (currentUser) {
    redirect("/welcome");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          Account Access
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Sign up with your name, email, and password to access the portal.
        </p>
      </div>

      <LoginForm initialView="signup" />
    </div>
  );
}
