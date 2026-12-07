export function toPlainEmployee(doc) {
  if (!doc) return null;
  const rawDependents = Array.isArray(doc.dependents)
    ? doc.dependents
        .map((d) => ({
          name: d?.name || "",
          relation: d?.relation || "",
        }))
        .filter((d) => d.name || d.relation)
    : [];

  const dependents =
    rawDependents.length > 0
      ? rawDependents
      : doc.dependentName || doc.dependentRelation
        ? [
            {
              name: doc.dependentName || "",
              relation: doc.dependentRelation || "",
            },
          ]
        : [];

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
    dependentName: doc.dependentName || dependents[0]?.name || "",
    dependentRelation: doc.dependentRelation || dependents[0]?.relation || "",
    dependents,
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
