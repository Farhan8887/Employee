import { MongoClient, ObjectId } from "./mongo-driver";

const globalForLeave = globalThis;

async function getDb() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not set.");
  }
  if (!globalForLeave.__mongoLeaveClientPromise) {
    const client = new MongoClient(uri);
    globalForLeave.__mongoLeaveClientPromise = client.connect().catch((err) => {
      globalForLeave.__mongoLeaveClientPromise = null;
      throw err;
    });
  }
  const client = await globalForLeave.__mongoLeaveClientPromise;
  return client.db();
}

function toPlain(doc) {
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return {
    id: _id ? String(_id) : doc.id || "",
    ...rest,
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : doc.createdAt || null,
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : doc.updatedAt || null,
  };
}

export async function ensureLeaveSeedData() {
  const db = await getDb();
  const typesCol = db.collection("leave_types");
  const policiesCol = db.collection("leave_policies");
  const assignCol = db.collection("leave_policy_assignments");
  const calCol = db.collection("holiday_calendars");
  const wfCol = db.collection("leave_workflows");

  const typeCount = await typesCol.countDocuments();
  let seededTypes = [];
  if (typeCount === 0) {
    const now = new Date();
    const defaults = [
      {
        name: "Casual Leave",
        code: "CL",
        paid: true,
        unit: "days",
        attachmentRequired: false,
        attachmentThresholdDays: 0,
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Sick Leave",
        code: "SL",
        paid: true,
        unit: "days",
        attachmentRequired: true,
        attachmentThresholdDays: 3,
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Earned Leave",
        code: "EL",
        paid: true,
        unit: "days",
        attachmentRequired: false,
        attachmentThresholdDays: 0,
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Maternity Leave",
        code: "ML",
        paid: true,
        unit: "days",
        attachmentRequired: true,
        attachmentThresholdDays: 1,
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Paternity Leave",
        code: "PL",
        paid: true,
        unit: "days",
        attachmentRequired: false,
        attachmentThresholdDays: 0,
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Comp-Off",
        code: "CO",
        paid: true,
        unit: "half-days",
        attachmentRequired: false,
        attachmentThresholdDays: 0,
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Loss of Pay",
        code: "LOP",
        paid: false,
        unit: "days",
        attachmentRequired: false,
        attachmentThresholdDays: 0,
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
    ];
    await typesCol.insertMany(defaults);
  }
  seededTypes = (await typesCol.find({}).sort({ createdAt: 1 }).toArray()).map(
    toPlain
  );

  const policyCount = await policiesCol.countDocuments();
  if (policyCount === 0 && seededTypes.length > 0) {
    const now = new Date();
    const defaultPolicy = {
      name: "Standard Organization Leave Policy",
      description: "Default annual leave policy for all active employees.",
      cycle: "calendar_year",
      status: "active",
      eligibility: {
        departments: [],
        employmentTypes: [],
        workModes: [],
        locations: [],
        genders: [],
        minServiceMonths: 0,
      },
      rules: [
        {
          leaveTypeCode: "CL",
          leaveTypeName: "Casual Leave",
          annualEntitlement: 12,
          accrualMethod: "monthly",
          accrualAmount: 1,
          proRata: true,
          carryForwardLimit: 4,
          encashmentLimit: 0,
          lapseOnYearEnd: true,
          maxBalance: 16,
          allowNegative: false,
          negativeLimit: 0,
          sandwichRule: false,
          noticePeriodDays: 0,
          backdateLimitDays: 7,
          maxConsecutiveDays: 5,
          blackoutDates: [],
        },
        {
          leaveTypeCode: "SL",
          leaveTypeName: "Sick Leave",
          annualEntitlement: 6,
          accrualMethod: "annual",
          accrualAmount: 6,
          proRata: true,
          carryForwardLimit: 0,
          encashmentLimit: 0,
          lapseOnYearEnd: true,
          maxBalance: 6,
          allowNegative: false,
          negativeLimit: 0,
          sandwichRule: false,
          noticePeriodDays: 0,
          backdateLimitDays: 14,
          maxConsecutiveDays: 6,
          blackoutDates: [],
        },
        {
          leaveTypeCode: "EL",
          leaveTypeName: "Earned Leave",
          annualEntitlement: 15,
          accrualMethod: "monthly",
          accrualAmount: 1.25,
          proRata: true,
          carryForwardLimit: 15,
          encashmentLimit: 10,
          lapseOnYearEnd: false,
          maxBalance: 30,
          allowNegative: false,
          negativeLimit: 0,
          sandwichRule: true,
          noticePeriodDays: 3,
          backdateLimitDays: 0,
          maxConsecutiveDays: 15,
          blackoutDates: [],
        },
        {
          leaveTypeCode: "CO",
          leaveTypeName: "Comp-Off",
          annualEntitlement: 0,
          accrualMethod: "earned",
          accrualAmount: 0,
          proRata: false,
          carryForwardLimit: 2,
          encashmentLimit: 0,
          lapseOnYearEnd: true,
          maxBalance: 10,
          allowNegative: false,
          negativeLimit: 0,
          sandwichRule: false,
          noticePeriodDays: 0,
          backdateLimitDays: 30,
          maxConsecutiveDays: 3,
          blackoutDates: [],
        },
        {
          leaveTypeCode: "LOP",
          leaveTypeName: "Loss of Pay",
          annualEntitlement: 0,
          accrualMethod: "none",
          accrualAmount: 0,
          proRata: false,
          carryForwardLimit: 0,
          encashmentLimit: 0,
          lapseOnYearEnd: true,
          maxBalance: 365,
          allowNegative: true,
          negativeLimit: 365,
          sandwichRule: false,
          noticePeriodDays: 0,
          backdateLimitDays: 30,
          maxConsecutiveDays: 60,
          blackoutDates: [],
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    const res = await policiesCol.insertOne(defaultPolicy);
    await assignCol.insertOne({
      policyId: String(res.insertedId),
      targetType: "all",
      targetValue: "all",
      effectiveFrom: "2026-01-01",
      effectiveTo: "",
      assignedBy: "system",
      createdAt: now,
    });
  }

  const calCount = await calCol.countDocuments();
  if (calCount === 0) {
    const now = new Date();
    await calCol.insertOne({
      year: 2026,
      location: "All Locations",
      name: "2026 Organization Holiday Calendar",
      weeklyOffs: [0, 6], // Sunday, Saturday
      optionalQuota: 2,
      holidays: [
        {
          id: "hol-1",
          name: "New Year's Day",
          date: "2026-01-01",
          type: "mandatory",
          recurring: true,
        },
        {
          id: "hol-2",
          name: "Republic Day",
          date: "2026-01-26",
          type: "mandatory",
          recurring: true,
        },
        {
          id: "hol-3",
          name: "Independence Day",
          date: "2026-08-15",
          type: "mandatory",
          recurring: true,
        },
        {
          id: "hol-4",
          name: "Gandhi Jayanti",
          date: "2026-10-02",
          type: "mandatory",
          recurring: true,
        },
        {
          id: "hol-5",
          name: "Diwali (Optional)",
          date: "2026-11-08",
          type: "optional",
          recurring: false,
        },
        {
          id: "hol-6",
          name: "Christmas Day",
          date: "2026-12-25",
          type: "mandatory",
          recurring: true,
        },
      ],
      createdAt: now,
      updatedAt: now,
    });
  }

  const wfCount = await wfCol.countDocuments();
  if (wfCount === 0) {
    const now = new Date();
    await wfCol.insertOne({
      name: "Default Leave Approval Workflow",
      leaveTypeCode: "*",
      minDays: 1,
      requireRejectComment: true,
      steps: [
        { order: 1, role: "reporting_manager", label: "Reporting Manager", approverEmail: "" },
        { order: 2, role: "hr", label: "HR Admin", approverEmail: "staffadmin@gmail.com" },
      ],
      createdAt: now,
      updatedAt: now,
    });
  }
}

export async function getAdminLeaveConfig() {
  await ensureLeaveSeedData();
  const db = await getDb();
  const [types, policies, assignments, calendars, workflows, ledger] =
    await Promise.all([
      db.collection("leave_types").find({}).sort({ createdAt: 1 }).toArray(),
      db.collection("leave_policies").find({}).sort({ createdAt: -1 }).toArray(),
      db
        .collection("leave_policy_assignments")
        .find({})
        .sort({ createdAt: -1 })
        .toArray(),
      db.collection("holiday_calendars").find({}).sort({ year: -1 }).toArray(),
      db.collection("leave_workflows").find({}).sort({ createdAt: 1 }).toArray(),
      db
        .collection("leave_ledger")
        .find({})
        .sort({ createdAt: -1 })
        .limit(50)
        .toArray(),
    ]);

  return {
    leaveTypes: types.map(toPlain),
    policies: policies.map(toPlain),
    assignments: assignments.map(toPlain),
    calendars: calendars.map(toPlain),
    workflows: workflows.map(toPlain),
    recentLedger: ledger.map(toPlain),
  };
}

export async function createOrUpdateLeaveType(payload, isEdit = false) {
  const db = await getDb();
  const col = db.collection("leave_types");
  const now = new Date();
  const name = String(payload?.name || "").trim();
  const code = String(payload?.code || "")
    .trim()
    .toUpperCase();
  if (!name || !code) {
    return { ok: false, status: 400, message: "Name and code are required." };
  }

  const doc = {
    name,
    code,
    paid: Boolean(payload?.paid ?? true),
    unit: ["days", "half-days", "hours"].includes(payload?.unit)
      ? payload.unit
      : "days",
    attachmentRequired: Boolean(payload?.attachmentRequired),
    attachmentThresholdDays: Number(payload?.attachmentThresholdDays || 0),
    status: ["active", "inactive", "archived"].includes(payload?.status)
      ? payload.status
      : "active",
    updatedAt: now,
  };

  if (isEdit && payload?.id && ObjectId.isValid(payload.id)) {
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(payload.id) },
      { $set: doc },
      { returnDocument: "after" }
    );
    return updated
      ? { ok: true, leaveType: toPlain(updated) }
      : { ok: false, status: 404, message: "Leave type not found." };
  }

  const existing = await col.findOne({ code });
  if (existing) {
    return { ok: false, status: 409, message: `Code ${code} already exists.` };
  }
  const res = await col.insertOne({ ...doc, createdAt: now });
  return { ok: true, leaveType: toPlain({ ...doc, _id: res.insertedId }) };
}

export async function updateLeaveTypeStatus(id, status) {
  if (!id || !ObjectId.isValid(id)) {
    return { ok: false, status: 400, message: "Invalid leave type ID." };
  }
  if (!["active", "inactive", "archived"].includes(status)) {
    return { ok: false, status: 400, message: "Invalid status." };
  }
  const db = await getDb();
  const updated = await db
    .collection("leave_types")
    .findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { status, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
  return updated
    ? { ok: true, leaveType: toPlain(updated) }
    : { ok: false, status: 404, message: "Leave type not found." };
}

export async function createOrUpdateLeavePolicy(payload, isEdit = false) {
  const db = await getDb();
  const col = db.collection("leave_policies");
  const now = new Date();
  const name = String(payload?.name || "").trim();
  if (!name) {
    return { ok: false, status: 400, message: "Policy name is required." };
  }
  const doc = {
    name,
    description: String(payload?.description || "").trim(),
    cycle: ["calendar_year", "financial_year", "joining_anniversary"].includes(
      payload?.cycle
    )
      ? payload.cycle
      : "calendar_year",
    status: payload?.status === "inactive" ? "inactive" : "active",
    eligibility: payload?.eligibility || {
      departments: [],
      employmentTypes: [],
      workModes: [],
      locations: [],
      genders: [],
      minServiceMonths: 0,
    },
    rules: Array.isArray(payload?.rules) ? payload.rules : [],
    updatedAt: now,
  };

  if (isEdit && payload?.id && ObjectId.isValid(payload.id)) {
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(payload.id) },
      { $set: doc },
      { returnDocument: "after" }
    );
    return updated
      ? { ok: true, policy: toPlain(updated) }
      : { ok: false, status: 404, message: "Policy not found." };
  }

  const res = await col.insertOne({ ...doc, createdAt: now });
  return { ok: true, policy: toPlain({ ...doc, _id: res.insertedId }) };
}

export async function assignLeavePolicy(payload, adminEmail) {
  const db = await getDb();
  const policyId = String(payload?.policyId || "").trim();
  if (!policyId) {
    return { ok: false, status: 400, message: "Policy ID is required." };
  }
  const doc = {
    policyId,
    targetType: ["all", "department", "employee"].includes(payload?.targetType)
      ? payload.targetType
      : "all",
    targetValue: String(payload?.targetValue || "all").trim(),
    effectiveFrom:
      String(payload?.effectiveFrom || "").trim() ||
      new Date().toISOString().slice(0, 10),
    effectiveTo: String(payload?.effectiveTo || "").trim(),
    assignedBy: adminEmail || "admin",
    createdAt: new Date(),
  };
  const res = await db.collection("leave_policy_assignments").insertOne(doc);
  return { ok: true, assignment: toPlain({ ...doc, _id: res.insertedId }) };
}

export async function saveHolidayCalendar(payload) {
  const db = await getDb();
  const col = db.collection("holiday_calendars");
  const now = new Date();
  const year = Number(payload?.year || new Date().getFullYear());
  const location = String(payload?.location || "All Locations").trim();
  const doc = {
    year,
    location,
    name: String(payload?.name || `${year} Holiday Calendar`).trim(),
    weeklyOffs: Array.isArray(payload?.weeklyOffs) ? payload.weeklyOffs : [0, 6],
    optionalQuota: Number(payload?.optionalQuota ?? 2),
    holidays: Array.isArray(payload?.holidays) ? payload.holidays : [],
    updatedAt: now,
  };

  if (payload?.id && ObjectId.isValid(payload.id)) {
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(payload.id) },
      { $set: doc },
      { returnDocument: "after" }
    );
    return updated
      ? { ok: true, calendar: toPlain(updated) }
      : { ok: false, status: 404, message: "Calendar not found." };
  }

  const res = await col.insertOne({ ...doc, createdAt: now });
  return { ok: true, calendar: toPlain({ ...doc, _id: res.insertedId }) };
}

export async function saveLeaveWorkflow(payload) {
  const db = await getDb();
  const col = db.collection("leave_workflows");
  const now = new Date();
  const doc = {
    name: String(payload?.name || "Leave Approval Workflow").trim(),
    leaveTypeCode: String(payload?.leaveTypeCode || "*").trim().toUpperCase(),
    minDays: Number(payload?.minDays || 1),
    requireRejectComment: Boolean(payload?.requireRejectComment ?? true),
    steps: Array.isArray(payload?.steps) ? payload.steps : [],
    updatedAt: now,
  };

  if (payload?.id && ObjectId.isValid(payload.id)) {
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(payload.id) },
      { $set: doc },
      { returnDocument: "after" }
    );
    return updated
      ? { ok: true, workflow: toPlain(updated) }
      : { ok: false, status: 404, message: "Workflow not found." };
  }
  const res = await col.insertOne({ ...doc, createdAt: now });
  return { ok: true, workflow: toPlain({ ...doc, _id: res.insertedId }) };
}

export async function appendLedgerEntry({
  employeeEmail,
  leaveTypeCode,
  policyId = "",
  type,
  amount,
  reason = "",
  referenceId = "",
  idempotencyKey = "",
  actorEmail = "system",
}) {
  const db = await getDb();
  const col = db.collection("leave_ledger");
  if (idempotencyKey) {
    const existing = await col.findOne({ idempotencyKey });
    if (existing) {
      return { ok: true, deduplicated: true, entry: toPlain(existing) };
    }
  }
  const doc = {
    employeeEmail: employeeEmail.trim().toLowerCase(),
    leaveTypeCode: leaveTypeCode.trim().toUpperCase(),
    policyId,
    type,
    amount: Number(amount),
    reason,
    referenceId,
    idempotencyKey,
    actorEmail,
    createdAt: new Date(),
  };
  const res = await col.insertOne(doc);
  return { ok: true, deduplicated: false, entry: toPlain({ ...doc, _id: res.insertedId }) };
}

export async function runIdempotentAccrual(periodKey, actorEmail) {
  await ensureLeaveSeedData();
  const db = await getDb();
  const employees = await db.collection("employees").find({}).toArray();
  const policies = await db
    .collection("leave_policies")
    .find({ status: "active" })
    .toArray();
  const defaultPolicy = policies[0];
  if (!defaultPolicy) return { ok: true, credited: 0 };

  let credited = 0;
  for (const emp of employees) {
    for (const rule of defaultPolicy.rules || []) {
      if (rule.accrualMethod === "monthly" && Number(rule.accrualAmount) > 0) {
        const res = await appendLedgerEntry({
          employeeEmail: emp.email,
          leaveTypeCode: rule.leaveTypeCode,
          policyId: String(defaultPolicy._id),
          type: "credit",
          amount: Number(rule.accrualAmount),
          reason: `Scheduled accrual (${periodKey})`,
          idempotencyKey: `accrual:${emp.email}:${rule.leaveTypeCode}:${periodKey}`,
          actorEmail,
        });
        if (!res.deduplicated) credited++;
      }
    }
  }
  return { ok: true, credited, periodKey };
}

export async function runYearEndCarryForwardJob(fromYear, actorEmail) {
  await ensureLeaveSeedData();
  const db = await getDb();
  const employees = await db.collection("employees").find({}).toArray();
  const policies = await db
    .collection("leave_policies")
    .find({ status: "active" })
    .toArray();
  const defaultPolicy = policies[0];
  if (!defaultPolicy) return { ok: true, carried: 0, lapsed: 0 };

  let carried = 0;
  let lapsed = 0;

  for (const emp of employees) {
    const email = (emp.email || "").trim().toLowerCase();
    if (!email) continue;
    const ledger = await db
      .collection("leave_ledger")
      .find({ employeeEmail: email })
      .toArray();

    for (const rule of defaultPolicy.rules || []) {
      const entries = ledger.filter(
        (l) => l.leaveTypeCode === rule.leaveTypeCode
      );
      const accrued = entries
        .filter((e) => e.type === "credit")
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      const cf = entries
        .filter((e) => e.type === "carry_forward")
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      const used = entries
        .filter((e) => e.type === "debit")
        .reduce((s, e) => s + Number(e.amount || 0), 0);

      const baseTotal =
        rule.accrualMethod === "earned" || rule.accrualMethod === "none"
          ? accrued + cf
          : Math.max(Number(rule.annualEntitlement || 0), accrued) + cf;
      const remaining = Math.max(0, baseTotal - used);

      const cfLimit = Number(rule.carryForwardLimit || 0);
      const toCarry = Math.min(remaining, cfLimit);
      const toLapse = rule.lapseOnYearEnd
        ? Math.max(0, remaining - toCarry)
        : 0;

      if (toCarry > 0) {
        const res = await appendLedgerEntry({
          employeeEmail: email,
          leaveTypeCode: rule.leaveTypeCode,
          policyId: String(defaultPolicy._id),
          type: "carry_forward",
          amount: toCarry,
          reason: `Year-end carry-forward from ${fromYear}`,
          idempotencyKey: `carry_forward:${email}:${rule.leaveTypeCode}:${fromYear}`,
          actorEmail,
        });
        if (!res.deduplicated) carried++;
      }

      if (toLapse > 0) {
        const res = await appendLedgerEntry({
          employeeEmail: email,
          leaveTypeCode: rule.leaveTypeCode,
          policyId: String(defaultPolicy._id),
          type: "lapse",
          amount: toLapse,
          reason: `Year-end lapse from ${fromYear}`,
          idempotencyKey: `lapse:${email}:${rule.leaveTypeCode}:${fromYear}`,
          actorEmail,
        });
        if (!res.deduplicated) lapsed++;
      }
    }
  }

  return { ok: true, carried, lapsed, fromYear };
}

export async function getEmployeeLeavePortalData(employee) {
  await ensureLeaveSeedData();
  const db = await getDb();
  const email = (employee?.email || "").trim().toLowerCase();

  const [types, policies, assignments, calendars, ledger, requests] =
    await Promise.all([
      db
        .collection("leave_types")
        .find({ status: "active" })
        .sort({ createdAt: 1 })
        .toArray(),
      db
        .collection("leave_policies")
        .find({ status: "active" })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection("leave_policy_assignments")
        .find({})
        .sort({ createdAt: -1 })
        .toArray(),
      db.collection("holiday_calendars").find({}).sort({ year: -1 }).toArray(),
      db
        .collection("leave_ledger")
        .find({ employeeEmail: email })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection("employee_requests")
        .find({ employeeEmail: email, category: "leave" })
        .sort({ createdAt: -1 })
        .toArray(),
    ]);

  const plainTypes = types.map(toPlain);
  const plainPolicies = policies.map(toPlain);
  const plainAssign = assignments.map(toPlain);
  const plainCalendars = calendars.map(toPlain);
  const empLocation = `${employee?.city || ""} ${employee?.country || ""}`
    .trim()
    .toLowerCase();
  const plainCalendar =
    plainCalendars.find(
      (c) =>
        empLocation &&
        c.location &&
        c.location.toLowerCase() !== "all locations" &&
        empLocation.includes(c.location.toLowerCase())
    ) ||
    plainCalendars[0] ||
    null;
  const plainLedger = ledger.map(toPlain);

  // Match policy assignment: employee > department > all
  const matchedAssign =
    plainAssign.find(
      (a) => a.targetType === "employee" && a.targetValue.toLowerCase() === email
    ) ||
    plainAssign.find(
      (a) =>
        a.targetType === "department" &&
        a.targetValue.toLowerCase() === (employee?.department || "").toLowerCase()
    ) ||
    plainAssign.find((a) => a.targetType === "all");

  const activePolicy =
    plainPolicies.find((p) => p.id === matchedAssign?.policyId) ||
    plainPolicies[0] ||
    null;

  const balances = (activePolicy?.rules || []).map((rule) => {
    const entries = plainLedger.filter(
      (l) => l.leaveTypeCode === rule.leaveTypeCode
    );
    const accrued = entries
      .filter((e) => e.type === "credit")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const carriedForward = entries
      .filter((e) => e.type === "carry_forward")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const used = entries
      .filter((e) => e.type === "debit")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const locked = entries
      .filter((e) => e.type === "lock")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const unlocked = entries
      .filter((e) => e.type === "unlock")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const pending = Math.max(0, locked - unlocked);

    const entitlement = Number(rule.annualEntitlement || 0);
    const baseTotal =
      rule.accrualMethod === "earned" || rule.accrualMethod === "none"
        ? accrued + carriedForward
        : Math.max(entitlement, accrued) + carriedForward;
    const available = baseTotal - used - pending;

    const lt = plainTypes.find((t) => t.code === rule.leaveTypeCode);

    return {
      leaveTypeCode: rule.leaveTypeCode,
      leaveTypeName: rule.leaveTypeName || lt?.name || rule.leaveTypeCode,
      unit: lt?.unit || "days",
      paid: lt?.paid ?? true,
      attachmentRequired: lt?.attachmentRequired || false,
      attachmentThresholdDays: lt?.attachmentThresholdDays || 0,
      entitlement,
      accrued,
      carriedForward,
      used,
      pending,
      available,
      rule,
    };
  });

  return {
    leaveTypes: plainTypes,
    policy: activePolicy,
    calendar: plainCalendar,
    calendars: plainCalendars,
    balances,
    ledger: plainLedger,
    requests: requests.map((r) => ({
      id: String(r._id),
      requestType: r.requestType,
      title: r.title,
      dateRange: r.dateRange || "",
      reason: r.reason || "",
      status: r.status || "Pending",
      adminNote: r.adminNote || "",
      createdAt:
        r.createdAt instanceof Date
          ? r.createdAt.toISOString()
          : r.createdAt || null,
    })),
  };
}

export function calculateWorkingDays({
  fromDate,
  toDate,
  startSession = "full",
  endSession = "full",
  calendar,
  sandwichRule = false,
}) {
  if (!fromDate) return { days: 0, holidaysHit: [], weeklyOffsHit: 0 };
  const start = new Date(fromDate);
  const end = new Date(toDate || fromDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return { days: 0, holidaysHit: [], weeklyOffsHit: 0 };
  }

  const weeklyOffs = new Set(calendar?.weeklyOffs || [0, 6]);
  const holidayMap = new Map(
    (calendar?.holidays || [])
      .filter((h) => h.type === "mandatory")
      .map((h) => [h.date, h.name])
  );

  let workingDays = 0;
  let weeklyOffsHit = 0;
  const holidaysHit = [];

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    const dow = d.getDay();
    const isWeeklyOff = weeklyOffs.has(dow);
    const holidayName = holidayMap.get(iso);

    if (isWeeklyOff) weeklyOffsHit++;
    if (holidayName) holidaysHit.push(`${holidayName} (${iso})`);

    if (sandwichRule || (!isWeeklyOff && !holidayName)) {
      workingDays += 1;
    }
  }

  if (workingDays > 0) {
    if (startSession !== "full") workingDays -= 0.5;
    if (toDate && toDate !== fromDate && endSession !== "full") {
      workingDays -= 0.5;
    }
  }

  return {
    days: Math.max(0, workingDays),
    holidaysHit,
    weeklyOffsHit,
  };
}
