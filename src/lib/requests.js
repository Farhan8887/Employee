import { MongoClient, ObjectId } from "./mongo-driver";

export const VALID_REQUEST_CATEGORIES = [
  "leave",
  "attendance",
  "expense",
  "travel",
  "helpdesk",
];

export const VALID_REQUEST_STATUSES = [
  "Pending",
  "Pending Approval",
  "Approved",
  "Rejected",
  "Open",
  "In Progress",
  "Resolved",
  "Policy Passed",
];

const globalForMongo = globalThis;

async function getRequestsCollection() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not set.");
  }
  if (!globalForMongo.__mongoRequestsClientPromise) {
    const client = new MongoClient(uri);
    globalForMongo.__mongoRequestsClientPromise = client
      .connect()
      .catch((err) => {
        globalForMongo.__mongoRequestsClientPromise = null;
        throw err;
      });
  }
  const client = await globalForMongo.__mongoRequestsClientPromise;
  return client.db().collection("employee_requests");
}

export function toPlainRequest(doc) {
  if (!doc) return null;
  const id = doc._id ? String(doc._id) : doc.id ? String(doc.id) : "";
  return {
    id,
    category: doc.category,
    requestType: doc.requestType,
    employeeId: doc.employeeId || null,
    employeeCode: doc.employeeCode || "",
    employeeName: doc.employeeName,
    employeeEmail: doc.employeeEmail,
    department: doc.department || "",
    title: doc.title,
    dateRange: doc.dateRange || "",
    reason: doc.reason || "",
    amount: doc.amount || "",
    metadata:
      doc.metadata && typeof doc.metadata === "object" ? doc.metadata : {},
    status: doc.status || "Pending",
    adminNote: doc.adminNote || "",
    decidedBy: doc.decidedBy || "",
    decidedAt:
      doc.decidedAt instanceof Date
        ? doc.decidedAt.toISOString()
        : doc.decidedAt || null,
    auditTrail: Array.isArray(doc.auditTrail) ? doc.auditTrail : [],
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

export async function listEmployeeRequests({ email, category } = {}) {
  const query = {};
  if (typeof email === "string" && email.trim()) {
    query.employeeEmail = email.trim().toLowerCase();
  }
  if (typeof category === "string" && category.trim()) {
    query.category = category.trim().toLowerCase();
  }

  try {
    const col = await getRequestsCollection();
    const docs = await col.find(query).sort({ createdAt: -1 }).toArray();
    return docs.map(toPlainRequest);
  } catch {
    return [];
  }
}

export async function createEmployeeRequest(rawInput) {
  const category =
    typeof rawInput?.category === "string"
      ? rawInput.category.trim().toLowerCase()
      : "";
  const requestType =
    typeof rawInput?.requestType === "string"
      ? rawInput.requestType.trim()
      : "";
  const employeeName =
    typeof rawInput?.employeeName === "string"
      ? rawInput.employeeName.trim()
      : "";
  const employeeEmail =
    typeof rawInput?.employeeEmail === "string"
      ? rawInput.employeeEmail.trim().toLowerCase()
      : "";
  const title =
    typeof rawInput?.title === "string" ? rawInput.title.trim() : "";

  if (!VALID_REQUEST_CATEGORIES.includes(category)) {
    return { ok: false, status: 400, message: "Invalid request category." };
  }
  if (!requestType) {
    return { ok: false, status: 400, message: "Request type is required." };
  }
  if (!employeeName || !employeeEmail) {
    return {
      ok: false,
      status: 400,
      message: "Employee name and email are required.",
    };
  }
  if (!title) {
    return { ok: false, status: 400, message: "Request title is required." };
  }

  const defaultStatus =
    category === "helpdesk"
      ? "Open"
      : typeof rawInput?.status === "string" && rawInput.status.trim()
        ? rawInput.status.trim()
        : "Pending";

  const now = new Date();
  const doc = {
    category,
    requestType,
    employeeId:
      typeof rawInput?.employeeId === "string" && rawInput.employeeId.trim()
        ? rawInput.employeeId.trim()
        : null,
    employeeCode:
      typeof rawInput?.employeeCode === "string"
        ? rawInput.employeeCode.trim()
        : "",
    employeeName,
    employeeEmail,
    department:
      typeof rawInput?.department === "string"
        ? rawInput.department.trim()
        : "",
    title,
    dateRange:
      typeof rawInput?.dateRange === "string" ? rawInput.dateRange.trim() : "",
    reason:
      typeof rawInput?.reason === "string" ? rawInput.reason.trim() : "",
    amount:
      typeof rawInput?.amount === "string" ? rawInput.amount.trim() : "",
    metadata:
      rawInput?.metadata && typeof rawInput.metadata === "object"
        ? rawInput.metadata
        : {},
    status: defaultStatus,
    adminNote: "",
    decidedBy: "",
    decidedAt: null,
    auditTrail: [
      {
        action: "Submitted",
        status: defaultStatus,
        actorEmail: employeeEmail,
        comment: rawInput?.reason ? String(rawInput.reason).trim() : "",
        timestamp: now.toISOString(),
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const col = await getRequestsCollection();
  const result = await col.insertOne(doc);

  return {
    ok: true,
    status: 201,
    request: toPlainRequest({ ...doc, _id: result.insertedId }),
  };
}

export async function updateEmployeeRequestStatus(
  id,
  rawStatus,
  adminNote,
  actorEmail = "admin"
) {
  if (!id || typeof id !== "string" || !ObjectId.isValid(id)) {
    return { ok: false, status: 400, message: "Invalid request ID." };
  }
  const status = typeof rawStatus === "string" ? rawStatus.trim() : "";
  if (!VALID_REQUEST_STATUSES.includes(status)) {
    return { ok: false, status: 400, message: "Invalid request status." };
  }

  try {
    const col = await getRequestsCollection();
    const now = new Date();
    const trimmedNote = typeof adminNote === "string" ? adminNote.trim() : "";
    const updateFields = {
      status,
      decidedBy: actorEmail,
      decidedAt: now,
      updatedAt: now,
    };
    if (typeof adminNote === "string") {
      updateFields.adminNote = trimmedNote;
    }

    const auditEntry = {
      action: status,
      status,
      actorEmail,
      comment: trimmedNote,
      timestamp: now.toISOString(),
    };

    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      {
        $set: updateFields,
        $push: { auditTrail: auditEntry },
      },
      { returnDocument: "after" }
    );

    if (!updated) {
      return { ok: false, status: 404, message: "Request not found." };
    }

    return {
      ok: true,
      status: 200,
      request: toPlainRequest(updated),
    };
  } catch {
    return { ok: false, status: 500, message: "Unable to update request." };
  }
}

export async function bulkUpdateEmployeeRequests(
  ids,
  rawStatus,
  adminNote,
  actorEmail = "admin"
) {
  if (!Array.isArray(ids) || ids.length === 0) {
    return { ok: false, status: 400, message: "No request IDs provided." };
  }
  const validIds = ids.filter((id) => typeof id === "string" && ObjectId.isValid(id));
  if (validIds.length === 0) {
    return { ok: false, status: 400, message: "No valid request IDs provided." };
  }
  const status = typeof rawStatus === "string" ? rawStatus.trim() : "";
  if (!VALID_REQUEST_STATUSES.includes(status)) {
    return { ok: false, status: 400, message: "Invalid request status." };
  }

  const results = [];
  for (const id of validIds) {
    const res = await updateEmployeeRequestStatus(
      id,
      status,
      adminNote,
      actorEmail
    );
    if (res.ok && res.request) {
      results.push(res.request);
    }
  }

  return {
    ok: true,
    status: 200,
    updatedCount: results.length,
    requests: results,
  };
}
