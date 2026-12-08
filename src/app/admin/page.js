import { connection } from "next/server";
import AdminPortalView from "@/components/AdminPortalView";
import { getAdminSession } from "@/lib/auth";
import { listEmployees } from "@/lib/employees";

export const metadata = {
  title: "Admin Portal | Employee Registration",
  description: "Admin Portal login and full organization management.",
};

export default async function AdminPage() {
  await connection();

  const admin = await getAdminSession();
  let employees = [];

  if (admin) {
    try {
      employees = await listEmployees();
    } catch {
      employees = [];
    }
  }

  return <AdminPortalView admin={admin} initialEmployees={employees} />;
}
