import { connection } from "next/server";
import AdminPortalView from "@/components/AdminPortalView";
import { getAdminSession } from "@/lib/auth";
import { listEmployees } from "@/lib/employees";
import { listEmployeeRequests } from "@/lib/requests";
import { listRegisteredUsers } from "@/lib/users";

export const metadata = {
  title: "Admin Portal | Employee Registration",
  description: "Admin Portal login and full organization management.",
};

export default async function AdminPage() {
  await connection();

  const admin = await getAdminSession();
  let employees = [];
  let registeredUsers = [];
  let requests = [];

  if (admin) {
    try {
      [employees, registeredUsers, requests] = await Promise.all([
        listEmployees(),
        listRegisteredUsers(),
        listEmployeeRequests(),
      ]);
    } catch {
      employees = [];
      registeredUsers = [];
      requests = [];
    }
  }

  return (
    <AdminPortalView
      key={admin ? admin.email : "guest"}
      admin={admin}
      initialEmployees={employees}
      initialRegisteredUsers={registeredUsers}
      initialRequests={requests}
    />
  );
}
