import { redirect } from "next/navigation";
import RegisterPageView from "@/components/RegisterPageView";
import { getAdminSession, getSessionUser } from "@/lib/auth";

export const metadata = {
  title: "Register Employee | Employee Registration",
};

export default async function RegisterPage() {
  const [currentUser, admin] = await Promise.all([
    getSessionUser(),
    getAdminSession(),
  ]);
  if (!currentUser && !admin) {
    redirect("/");
  }

  return (
    <RegisterPageView
      initialEmail={currentUser?.email || ""}
      initialFullName={currentUser?.name || ""}
    />
  );
}
