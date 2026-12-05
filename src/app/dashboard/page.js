import { redirect } from "next/navigation";
import { connection } from "next/server";
import DashboardShell from "@/components/DashboardShell";
import { getSessionToken, getSessionUser } from "@/lib/auth";
import { getEmployeeProfileByEmail } from "@/lib/users";

export const metadata = {
  title: "Dashboard | Employee Registration",
  description: "Employee onboarding dashboard and profile portal.",
};

export default async function DashboardPage() {
  await connection();

  const sessionUser = await getSessionUser();
  const jwtToken = await getSessionToken();
  if (!sessionUser) {
    redirect("/");
  }

  const employee = await getEmployeeProfileByEmail(sessionUser.email);
  if (!employee) {
    redirect("/welcome");
  }

  return (
    <DashboardShell
      employee={employee}
      allEmployees={[employee]}
      jwtToken={jwtToken || ""}
    />
  );
}
