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
  const nameParts = (sessionUser.name || "Employee").trim().split(/\s+/);
  const activeEmployee = employee || {
    id: sessionUser.id,
    employeeCode: sessionUser.employeeCode || "PENDING",
    firstName: nameParts[0] || "Employee",
    lastName: nameParts.slice(1).join(" "),
    email: sessionUser.email,
    emailVerified: true,
    phone: "—",
    gender: "—",
    age: 0,
    dateOfBirth: "",
    department: sessionUser.department || "Pending Assignment",
    jobTitle: "Registered Employee",
    employmentType: "Full-time",
    workMode: "Onsite",
    status: sessionUser.status || "Registered",
    startDate: "",
    dependents: [],
  };

  return (
    <DashboardShell
      employee={activeEmployee}
      allEmployees={[activeEmployee]}
      jwtToken={jwtToken || ""}
    />
  );
}
