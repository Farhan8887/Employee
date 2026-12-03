import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getSessionUser } from "@/lib/auth";

export const metadata = {
  title: "Login | StaffPortal",
  description: "Sign in to StaffPortal using your password or email OTP.",
};

export default async function LoginPage() {
  const currentUser = await getSessionUser();
  if (currentUser) {
    redirect("/welcome");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:px-8">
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
  );
}
