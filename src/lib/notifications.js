import { MongoClient, ObjectId } from "./mongo-driver";

const globalForMongo = globalThis;

async function getNotificationsCollection() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not set.");
  }
  if (!globalForMongo.__mongoNotificationsClientPromise) {
    const client = new MongoClient(uri);
    globalForMongo.__mongoNotificationsClientPromise = client
      .connect()
      .catch((err) => {
        globalForMongo.__mongoNotificationsClientPromise = null;
        throw err;
      });
  }
  const client = await globalForMongo.__mongoNotificationsClientPromise;
  return client.db().collection("notifications");
}

export function toPlainNotification(doc) {
  if (!doc) return null;
  return {
    id: doc._id ? String(doc._id) : "",
    employeeEmail: doc.employeeEmail || "",
    requestId: doc.requestId || "",
    title: doc.title || "",
    message: doc.message || "",
    status: doc.status || "",
    read: Boolean(doc.read),
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : doc.createdAt || null,
  };
}

export async function createEmployeeNotification({
  employeeEmail,
  requestId,
  title,
  message,
  status,
}) {
  if (!employeeEmail) return null;
  try {
    const col = await getNotificationsCollection();
    const doc = {
      employeeEmail: employeeEmail.trim().toLowerCase(),
      requestId: requestId || "",
      title: title || "Request Updated",
      message: message || "",
      status: status || "",
      read: false,
      createdAt: new Date(),
    };
    const res = await col.insertOne(doc);
    return toPlainNotification({ ...doc, _id: res.insertedId });
  } catch {
    return null;
  }
}

export async function listEmployeeNotifications(email) {
  if (!email) return [];
  try {
    const col = await getNotificationsCollection();
    const docs = await col
      .find({ employeeEmail: email.trim().toLowerCase() })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();
    return docs.map(toPlainNotification);
  } catch {
    return [];
  }
}

export async function markNotificationRead(id, email) {
  if (!id || !ObjectId.isValid(id) || !email) return false;
  try {
    const col = await getNotificationsCollection();
    const res = await col.updateOne(
      { _id: new ObjectId(id), employeeEmail: email.trim().toLowerCase() },
      { $set: { read: true } }
    );
    return res.matchedCount > 0;
  } catch {
    return false;
  }
}
