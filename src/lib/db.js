import { MongoClient } from "./mongo-driver";

const globalForMongo = globalThis;
const INDEX_VERSION = 3;

function getMongoUri() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add your MongoDB connection string to .env.local."
    );
  }
  return uri;
}

async function getClient() {
  const uri = getMongoUri();

  if (!globalForMongo.__mongoClientPromise || globalForMongo.__mongoUri !== uri) {
    if (globalForMongo.__mongoClient) {
      try {
        await globalForMongo.__mongoClient.close();
      } catch {
        // Ignore close errors on reconnect
      }
    }

    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 30000,
      connectTimeoutMS: 20000,
    });

    globalForMongo.__mongoUri = uri;
    globalForMongo.__mongoIndexesPromise = null;
    globalForMongo.__mongoClientPromise = client
      .connect()
      .then((connected) => {
        globalForMongo.__mongoClient = connected;
        return connected;
      })
      .catch((err) => {
        globalForMongo.__mongoClientPromise = null;
        throw err;
      });
  }

  return globalForMongo.__mongoClientPromise;
}

async function ensureIndexes(db) {
  const employees = db.collection("employees");
  const verifications = db.collection("email_verifications");
  const users = db.collection("users");
  await Promise.all([
    employees.createIndex({ email: 1 }, { unique: true }),
    employees.createIndex({ employeeCode: 1 }, { unique: true }),
    employees.createIndex({ department: 1 }),
    employees.createIndex({ createdAt: -1, _id: -1 }),
    verifications.createIndex({ email: 1 }, { unique: true }),
    verifications.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    users.createIndex({ email: 1 }, { unique: true }),
  ]);
}

export async function getMongoDb() {
  const client = await getClient();
  const configuredDbName = process.env.MONGODB_DB?.trim();
  let db = client.db(configuredDbName || undefined);

  if (!configuredDbName && db.databaseName === "test") {
    db = client.db("Employee");
  }

  if (
    !globalForMongo.__mongoIndexesPromise ||
    globalForMongo.__mongoDbName !== db.databaseName ||
    globalForMongo.__mongoIndexVersion !== INDEX_VERSION
  ) {
    globalForMongo.__mongoDbName = db.databaseName;
    globalForMongo.__mongoIndexVersion = INDEX_VERSION;
    globalForMongo.__mongoIndexesPromise = ensureIndexes(db).catch((err) => {
      globalForMongo.__mongoIndexesPromise = null;
      globalForMongo.__mongoIndexVersion = null;
      throw err;
    });
  }

  await globalForMongo.__mongoIndexesPromise;
  return db;
}

export async function getEmployeesCollection() {
  const db = await getMongoDb();
  return {
    db,
    employees: db.collection("employees"),
    verifications: db.collection("email_verifications"),
    users: db.collection("users"),
  };
}

export function toPlainEmployee(doc) {
  if (!doc) return null;
  return {
    id: doc.id ? String(doc.id) : doc._id.toString(),
    employeeCode: doc.employeeCode || "",
    firstName: doc.firstName || "",
    lastName: doc.lastName || "",
    email: doc.email || "",
    emailVerified: Boolean(doc.emailVerified),
    phone: doc.phone || "",
    gender: doc.gender || "",
    age:
      doc.age !== null && doc.age !== undefined ? Number(doc.age) : null,
    dateOfBirth: doc.dateOfBirth || "",
    department: doc.department || "",
    jobTitle: doc.jobTitle || "",
    employmentType: doc.employmentType || "",
    workMode: doc.workMode || "",
    status: doc.status || "Active",
    startDate: doc.startDate || "",
    address: doc.address || "",
    city: doc.city || "",
    country: doc.country || "",
    emergencyContactName: doc.emergencyContactName || "",
    emergencyContactPhone: doc.emergencyContactPhone || "",
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : String(doc.createdAt || ""),
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : String(doc.updatedAt || ""),
  };
}
