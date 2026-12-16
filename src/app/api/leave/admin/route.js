import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  appendLedgerEntry,
  assignLeavePolicy,
  createOrUpdateLeavePolicy,
  createOrUpdateLeaveType,
  getAdminLeaveConfig,
  runIdempotentAccrual,
  runYearEndCarryForwardJob,
  saveHolidayCalendar,
  saveLeaveWorkflow,
  updateLeaveTypeStatus,
} from "@/lib/leave-management";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { message: "Admin authentication required." },
      { status: 401 }
    );
  }
  const config = await getAdminLeaveConfig();
  return NextResponse.json(config);
}

export async function POST(request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { message: "Admin authentication required." },
      { status: 401 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON." }, { status: 400 });
  }

  const action = body?.action;
  let res;

  switch (action) {
    case "create_type":
      res = await createOrUpdateLeaveType(body.payload, false);
      break;
    case "update_type":
      res = await createOrUpdateLeaveType(body.payload, true);
      break;
    case "toggle_type_status":
      res = await updateLeaveTypeStatus(body.id, body.status);
      break;
    case "create_policy":
      res = await createOrUpdateLeavePolicy(body.payload, false);
      break;
    case "update_policy":
      res = await createOrUpdateLeavePolicy(body.payload, true);
      break;
    case "assign_policy":
      res = await assignLeavePolicy(body.payload, admin.email);
      break;
    case "save_calendar":
      res = await saveHolidayCalendar(body.payload);
      break;
    case "save_workflow":
      res = await saveLeaveWorkflow(body.payload);
      break;
    case "run_accrual":
      res = await runIdempotentAccrual(
        body.periodKey || new Date().toISOString().slice(0, 7),
        admin.email
      );
      break;
    case "run_year_end":
      res = await runYearEndCarryForwardJob(
        Number(body.fromYear || new Date().getFullYear()),
        admin.email
      );
      break;
    case "adjust_ledger":
      res = await appendLedgerEntry({
        ...body.payload,
        actorEmail: admin.email,
      });
      break;
    default:
      return NextResponse.json({ message: "Unknown action." }, { status: 400 });
  }

  if (!res?.ok) {
    return NextResponse.json(
      { message: res?.message || "Operation failed." },
      { status: res?.status || 400 }
    );
  }

  const config = await getAdminLeaveConfig();
  return NextResponse.json({ ...res, config });
}
