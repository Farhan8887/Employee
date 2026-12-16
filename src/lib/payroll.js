import { MongoClient } from "./mongo-driver";

const globalForPayroll = globalThis;

async function getPayrollCollection() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not set.");
  }
  if (!globalForPayroll.__mongoPayrollClientPromise) {
    const client = new MongoClient(uri);
    globalForPayroll.__mongoPayrollClientPromise = client
      .connect()
      .catch((err) => {
        globalForPayroll.__mongoPayrollClientPromise = null;
        throw err;
      });
  }
  const client = await globalForPayroll.__mongoPayrollClientPromise;
  return client.db().collection("employee_payroll");
}

export function toPlainPayroll(doc) {
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return {
    id: _id ? String(_id) : "",
    ...rest,
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : doc.updatedAt || null,
  };
}

export async function listEmployeePayrolls(email) {
  try {
    const col = await getPayrollCollection();
    const query = email ? { employeeEmail: email.trim().toLowerCase() } : {};
    const docs = await col.find(query).toArray();
    return docs.map(toPlainPayroll);
  } catch {
    return [];
  }
}

export async function upsertEmployeePayroll(payload, adminEmail) {
  const employeeEmail = String(payload?.employeeEmail || "")
    .trim()
    .toLowerCase();
  if (!employeeEmail) {
    return { ok: false, status: 400, message: "Employee email is required." };
  }

  const annualCtc = Math.max(0, Number(payload?.annualCtc || 1056000));
  const basicPercent = Math.min(80, Math.max(10, Number(payload?.basicPercent ?? 40)));
  const hraPercent = Math.min(50, Math.max(0, Number(payload?.hraPercent ?? 20)));
  const pfMonthly = Math.max(0, Number(payload?.pfMonthly ?? 1800));
  const professionalTaxMonthly = Math.max(
    0,
    Number(payload?.professionalTaxMonthly ?? 200)
  );
  const tdsMonthly = Math.max(0, Number(payload?.tdsMonthly ?? 4500));
  const taxRegime =
    payload?.taxRegime === "Old Regime" ? "Old Regime" : "New Regime";

  const monthlyGross = Math.round(annualCtc / 12);
  const basicMonthly = Math.round((monthlyGross * basicPercent) / 100);
  const hraMonthly = Math.round((monthlyGross * hraPercent) / 100);
  const specialAllowanceMonthly = Math.max(
    0,
    monthlyGross - basicMonthly - hraMonthly
  );
  const totalDeductionsMonthly =
    pfMonthly + professionalTaxMonthly + tdsMonthly;
  const netMonthly = Math.max(0, monthlyGross - totalDeductionsMonthly);

  const doc = {
    employeeEmail,
    employeeId: payload?.employeeId || "",
    employeeCode: payload?.employeeCode || "",
    employeeName: payload?.employeeName || "",
    department: payload?.department || "",
    annualCtc,
    basicPercent,
    hraPercent,
    monthlyGross,
    basicMonthly,
    hraMonthly,
    specialAllowanceMonthly,
    pfMonthly,
    professionalTaxMonthly,
    tdsMonthly,
    totalDeductionsMonthly,
    netMonthly,
    taxRegime,
    updatedBy: adminEmail || "admin",
    updatedAt: new Date(),
  };

  const col = await getPayrollCollection();
  const updated = await col.findOneAndUpdate(
    { employeeEmail },
    { $set: doc },
    { upsert: true, returnDocument: "after" }
  );

  return { ok: true, payroll: toPlainPayroll(updated) };
}
