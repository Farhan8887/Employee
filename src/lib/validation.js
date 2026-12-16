export const DEPARTMENTS = [
  "Engineering",
  "Product",
  "Design",
  "Human Resources",
  "Finance",
  "Marketing",
  "Sales",
  "Operations",
  "Customer Support",
  "Legal",
];

export const EMPLOYMENT_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Intern",
];

export const WORK_MODES = ["Onsite", "Hybrid", "Remote"];

export const EMPLOYEE_STATUSES = [
  "Registered",
  "Active",
  "Complete",
  "Form Reopened",
];

export const DEPENDENT_RELATIONS = [
  "Spouse",
  "Parent",
  "Child",
  "Sibling",
  "Other",
];

export const GENDERS = [
  "Male",
  "Female",
  "Non-binary",
  "Other",
  "Prefer not to say",
];

export const MIN_EMPLOYEE_AGE = 16;
export const MAX_EMPLOYEE_AGE = 100;
export const MIN_PASSWORD_LENGTH = 8;

export const INITIAL_EMPLOYEE_FORM = {
  employeeCode: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  gender: "",
  age: "",
  dateOfBirth: "",
  department: "",
  jobTitle: "",
  employmentType: "Full-time",
  workMode: "Onsite",
  status: "Registered",
  startDate: "",
  address: "",
  city: "",
  country: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  bankName: "",
  bankAccountNumber: "",
  ifscCode: "",
  dependentName: "",
  dependentRelation: "",
  dependents: [{ name: "", relation: "" }],
};

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function cleanAgeString(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return cleanString(value);
}

const EMAIL_DOMAIN_TYPOS = {
  "gl.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gimail.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.om": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "hotmal.com": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com",
  "outloo.com": "outlook.com",
  "outlook.con": "outlook.com",
  "iclud.com": "icloud.com",
  "icoud.com": "icloud.com",
  "icloud.con": "icloud.com",
};

function hasValidEmailSyntax(email) {
  if (!email || email.length > 160) {
    return false;
  }

  const parts = email.split("@");
  if (parts.length !== 2) {
    return false;
  }

  const [local, domain] = parts;
  if (
    !local ||
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)
  ) {
    return false;
  }

  if (
    !domain ||
    domain.length > 253 ||
    domain.startsWith(".") ||
    domain.endsWith(".") ||
    domain.includes("..")
  ) {
    return false;
  }

  const labels = domain.split(".");
  if (labels.length < 2) {
    return false;
  }

  for (const label of labels) {
    if (
      !label ||
      label.length > 63 ||
      label.startsWith("-") ||
      label.endsWith("-") ||
      !/^[a-z0-9-]+$/.test(label)
    ) {
      return false;
    }
  }

  const tld = labels[labels.length - 1];
  return /^[a-z]{2,}$/.test(tld);
}

export function getEmailSuggestion(value) {
  const email = cleanString(value).toLowerCase();
  if (!hasValidEmailSyntax(email)) {
    return "";
  }
  const [local, domain] = email.split("@");
  const suggestedDomain = EMAIL_DOMAIN_TYPOS[domain];
  return suggestedDomain ? `${local}@${suggestedDomain}` : "";
}

export function getEmailValidationError(value) {
  const email = cleanString(value).toLowerCase();
  if (!email) {
    return "Email address is required.";
  }
  if (!hasValidEmailSyntax(email)) {
    return "Enter a valid email address (e.g. name@gmail.com).";
  }
  const suggestion = getEmailSuggestion(email);
  if (suggestion) {
    return `Invalid email domain. Did you mean ${suggestion}?`;
  }
  return "";
}

export function isValidEmail(value) {
  return getEmailValidationError(value) === "";
}

export function isValidOtpCode(value) {
  return /^\d{6}$/.test(cleanString(value));
}

function parseDateParts(value) {
  const cleaned = cleanString(value);
  let year;
  let month;
  let day;

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(cleaned)) {
    const [dayStr, monthStr, yearStr] = cleaned.split("/");
    day = Number(dayStr);
    month = Number(monthStr);
    year = Number(yearStr);
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    const [yearStr, monthStr, dayStr] = cleaned.split("-");
    year = Number(yearStr);
    month = Number(monthStr);
    day = Number(dayStr);
  } else {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  const dd = String(day).padStart(2, "0");
  const mm = String(month).padStart(2, "0");
  const yyyy = String(year).padStart(4, "0");

  return {
    year,
    month,
    day,
    iso: `${yyyy}-${mm}-${dd}`,
    ddmmyyyy: `${dd}/${mm}/${yyyy}`,
  };
}

function isValidIsoDate(value) {
  return Boolean(parseDateParts(value));
}

export function formatDateToDDMMYYYY(value) {
  const parsed = parseDateParts(value);
  return parsed ? parsed.ddmmyyyy : cleanString(value);
}

export function formatDateToIso(value) {
  const parsed = parseDateParts(value);
  return parsed ? parsed.iso : "";
}

export function isValidPhone(value) {
  const phone = cleanString(value);
  if (!phone || phone.length > 30) {
    return false;
  }
  if (!/^\+?[\d\s().-]+$/.test(phone) || !/\d$/.test(phone)) {
    return false;
  }
  if (/[.\-()]{2,}/.test(phone.replace(/\s+/g, ""))) {
    return false;
  }
  const openParens = (phone.match(/\(/g) || []).length;
  const closeParens = (phone.match(/\)/g) || []).length;
  if (openParens !== closeParens || openParens > 1) {
    return false;
  }

  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    return false;
  }
  if (/^(\d)\1+$/.test(digits)) {
    return false;
  }
  return true;
}

export function validateSingleField(name, value) {
  const cleaned = cleanString(value);
  if (name === "email") {
    return getEmailValidationError(cleaned);
  }
  if (name === "phone") {
    if (!cleaned) return "Phone number is required.";
    if (!isValidPhone(cleaned)) {
      return "Enter a valid 10–15 digit phone number (e.g. +91 98765 43210).";
    }
    return "";
  }
  if (name === "emergencyContactPhone") {
    if (cleaned && !isValidPhone(cleaned)) {
      return "Enter a valid 10–15 digit emergency phone number.";
    }
    return "";
  }
  if (name === "dateOfBirth") {
    if (!cleaned) return "";
    const parsed = parseDateParts(cleaned);
    if (!parsed) {
      return "Enter date of birth in DD/MM/YYYY format.";
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    if (parsed.iso < "1900-01-01" || parsed.iso > todayIso) {
      return "Date of birth cannot be in the future.";
    }
    return "";
  }
  if (name === "startDate") {
    if (!cleaned) return "Start date is required.";
    if (!parseDateParts(cleaned)) {
      return "Enter start date in DD/MM/YYYY format.";
    }
    return "";
  }
  return "";
}

export function calculateAgeFromDob(dob) {
  const parsed = parseDateParts(dob);
  if (!parsed) {
    return null;
  }
  const { year, month, day } = parsed;
  const now = new Date();
  let age = now.getFullYear() - year;
  const monthDiff = now.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < day)) {
    age -= 1;
  }
  return age >= MIN_EMPLOYEE_AGE && age <= MAX_EMPLOYEE_AGE ? age : null;
}

export function normalizeEmployeeInput(raw = {}) {
  return {
    employeeCode: cleanString(raw.employeeCode).toUpperCase(),
    firstName: cleanString(raw.firstName),
    lastName: cleanString(raw.lastName),
    email: cleanString(raw.email).toLowerCase(),
    phone: cleanString(raw.phone),
    password: typeof raw.password === "string" ? raw.password : "",
    confirmPassword:
      typeof raw.confirmPassword === "string" ? raw.confirmPassword : "",
    gender: cleanString(raw.gender),
    age: cleanAgeString(raw.age),
    dateOfBirth: cleanString(raw.dateOfBirth),
    department: cleanString(raw.department),
    jobTitle: cleanString(raw.jobTitle),
    employmentType: cleanString(raw.employmentType),
    workMode: cleanString(raw.workMode),
    status: cleanString(raw.status) || "Registered",
    startDate: cleanString(raw.startDate),
    address: cleanString(raw.address),
    city: cleanString(raw.city),
    country: cleanString(raw.country),
    emergencyContactName: cleanString(raw.emergencyContactName),
    emergencyContactPhone: cleanString(raw.emergencyContactPhone),
    bankName: cleanString(raw.bankName),
    bankAccountNumber: cleanString(raw.bankAccountNumber),
    ifscCode: cleanString(raw.ifscCode).toUpperCase(),
    dependentName: cleanString(raw.dependentName),
    dependentRelation: cleanString(raw.dependentRelation),
    dependents: Array.isArray(raw.dependents)
      ? raw.dependents
          .map((d) => ({
            name: cleanString(d?.name),
            relation: cleanString(d?.relation),
          }))
          .filter((d) => d.name || d.relation)
      : cleanString(raw.dependentName) || cleanString(raw.dependentRelation)
        ? [
            {
              name: cleanString(raw.dependentName),
              relation: cleanString(raw.dependentRelation),
            },
          ]
        : [],
  };
}

export function validateEmployeeInput(raw) {
  const data = normalizeEmployeeInput(raw);
  const errors = {};

  if (!data.firstName) {
    errors.firstName = "First name is required.";
  } else if (data.firstName.length > 80) {
    errors.firstName = "First name must be 80 characters or fewer.";
  }

  if (!data.lastName) {
    errors.lastName = "Last name is required.";
  } else if (data.lastName.length > 80) {
    errors.lastName = "Last name must be 80 characters or fewer.";
  }

  const emailError = getEmailValidationError(data.email);
  if (emailError) {
    errors.email = emailError;
  }

  if (!data.phone) {
    errors.phone = "Phone number is required.";
  } else if (!isValidPhone(data.phone)) {
    errors.phone =
      "Enter a valid 10–15 digit phone number (e.g. +91 98765 43210).";
  }

  if (data.password || data.confirmPassword) {
    if (!data.password) {
      errors.password = "Password is required.";
    } else if (
      data.password.length < MIN_PASSWORD_LENGTH ||
      data.password.length > 100
    ) {
      errors.password = `Password must be ${MIN_PASSWORD_LENGTH}–100 characters.`;
    }

    if (!data.confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (data.confirmPassword !== data.password) {
      errors.confirmPassword = "Passwords do not match.";
    }
  }

  if (!data.gender) {
    errors.gender = "Please select a gender.";
  } else if (!GENDERS.includes(data.gender)) {
    errors.gender = "Selected gender is not valid.";
  }

  if (!data.age) {
    errors.age = "Age is required.";
  } else if (!/^\d+$/.test(data.age)) {
    errors.age = "Age must be a whole number.";
  } else {
    const numericAge = Number(data.age);
    if (numericAge < MIN_EMPLOYEE_AGE || numericAge > MAX_EMPLOYEE_AGE) {
      errors.age = `Age must be between ${MIN_EMPLOYEE_AGE} and ${MAX_EMPLOYEE_AGE}.`;
    }
  }

  if (data.dateOfBirth) {
    const parsedDob = parseDateParts(data.dateOfBirth);
    if (!parsedDob) {
      errors.dateOfBirth = "Enter a valid date of birth (DD/MM/YYYY).";
    } else {
      const todayIso = new Date().toISOString().slice(0, 10);
      if (parsedDob.iso < "1900-01-01" || parsedDob.iso > todayIso) {
        errors.dateOfBirth = "Date of birth cannot be in the future.";
      } else {
        data.dateOfBirth = parsedDob.ddmmyyyy;
      }
    }
  }

  if (data.employeeCode) {
    if (!/^[A-Z0-9_-]{2,24}$/.test(data.employeeCode)) {
      errors.employeeCode =
        "Employee code must be 2–24 characters (letters, numbers, - or _).";
    }
  }

  if (!data.department) {
    data.department = "Pending Assignment";
  } else if (
    data.department !== "Pending Assignment" &&
    !DEPARTMENTS.includes(data.department)
  ) {
    errors.department = "Selected department is not valid.";
  }

  if (!data.jobTitle) {
    data.jobTitle = "Pending Assignment";
  } else if (data.jobTitle.length < 2 || data.jobTitle.length > 100) {
    errors.jobTitle = "Job title must be between 2 and 100 characters.";
  }

  if (!data.employmentType) {
    data.employmentType = "Full-time";
  } else if (!EMPLOYMENT_TYPES.includes(data.employmentType)) {
    errors.employmentType = "Selected employment type is not valid.";
  }

  if (!data.workMode) {
    data.workMode = "Onsite";
  } else if (!WORK_MODES.includes(data.workMode)) {
    errors.workMode = "Selected work mode is not valid.";
  }

  if (!EMPLOYEE_STATUSES.includes(data.status)) {
    data.status = "Active";
  }

  if (!data.startDate) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yyyy = now.getFullYear();
    data.startDate = `${dd}/${mm}/${yyyy}`;
  } else {
    const parsedStart = parseDateParts(data.startDate);
    if (!parsedStart) {
      errors.startDate = "Enter a valid start date (DD/MM/YYYY).";
    } else {
      data.startDate = parsedStart.ddmmyyyy;
    }
  }

  if (data.address.length > 200) {
    errors.address = "Street address must be 200 characters or fewer.";
  }

  if (data.city.length > 80) {
    errors.city = "City must be 80 characters or fewer.";
  }

  if (data.country.length > 80) {
    errors.country = "Country must be 80 characters or fewer.";
  }

  if (data.emergencyContactName.length > 100) {
    errors.emergencyContactName =
      "Emergency contact name must be 100 characters or fewer.";
  }

  if (data.emergencyContactPhone && !isValidPhone(data.emergencyContactPhone)) {
    errors.emergencyContactPhone =
      "Enter a valid 10–15 digit emergency phone number.";
  }

  if (data.bankName.length > 100) {
    errors.bankName = "Bank name must be 100 characters or fewer.";
  }

  if (
    data.bankAccountNumber &&
    !/^[A-Za-z0-9-]{6,30}$/.test(data.bankAccountNumber)
  ) {
    errors.bankAccountNumber =
      "Account number must be 6–30 letters or digits.";
  }

  if (data.ifscCode && !/^[A-Z0-9-]{4,20}$/.test(data.ifscCode)) {
    errors.ifscCode = "IFSC / Routing code must be 4–20 alphanumeric characters.";
  }

  if (data.dependentName.length > 100) {
    errors.dependentName = "Dependent name must be 100 characters or fewer.";
  }

  if (
    data.dependentRelation &&
    !DEPENDENT_RELATIONS.includes(data.dependentRelation)
  ) {
    errors.dependentRelation = "Selected dependent relationship is not valid.";
  }

  for (let i = 0; i < data.dependents.length; i += 1) {
    const dep = data.dependents[i];
    if (!dep.name) {
      errors.dependents = `Dependent #${i + 1} name is required when relationship is selected.`;
      break;
    }
    if (dep.name.length > 100) {
      errors.dependents = `Dependent #${i + 1} name must be 100 characters or fewer.`;
      break;
    }
    if (dep.relation && !DEPENDENT_RELATIONS.includes(dep.relation)) {
      errors.dependents = `Dependent #${i + 1} relationship is not valid.`;
      break;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}
