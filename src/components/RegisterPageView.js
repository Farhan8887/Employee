import EmployeeRegistrationForm from "@/components/EmployeeRegistrationForm";
import { formatDateToDDMMYYYY } from "@/lib/validation";

export default function RegisterPageView({
  initialEmail = "",
  initialFullName = "",
}) {
  const today = formatDateToDDMMYYYY(new Date().toLocaleDateString("en-CA"));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 max-w-2xl">
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          Employee Onboarding
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Employee Registration
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Employees can enter their personal, role, and emergency contact
          details below. Every submission is validated and permanently stored in
          MongoDB.
        </p>
      </div>

      <EmployeeRegistrationForm
        defaultStartDate={today}
        initialEmail={initialEmail}
        initialFullName={initialFullName}
      />
    </div>
  );
}
