import { redirect } from "next/navigation";
import RegisterPageView from "@/components/RegisterPageView";
import { getSessionUser } from "@/lib/auth";

export const metadata = {
  title: "Register Employee | Employee Registration",
};

export default async function RegisterPage() {
  const currentUser = await getSessionUser();
  if (!currentUser) {
    redirect("/");
  }

  return (
    <RegisterPageView
      initialEmail={currentUser.email || ""}
      initialFullName={currentUser.name || ""}
    />
  );
}
