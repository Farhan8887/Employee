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
    bankName: doc.bankName || "",
    bankAccountNumber: doc.bankAccountNumber || "",
    ifscCode: doc.ifscCode || "",
    dependentName: doc.dependentName || "",
    dependentRelation: doc.dependentRelation || "",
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
