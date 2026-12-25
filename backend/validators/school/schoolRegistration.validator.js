const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9][0-9\s().-]{6,23}$/;
const CATEGORIES = ["nursery", "primary", "jss", "sss"];
const issue = (message, field) => ({ message, path: field ? [field] : [] });

function parseObjectField(value, field, errors) {
  if (value === undefined || value === null || value === "") return {};
  if (typeof value === "object" && !Array.isArray(value)) return value;
  if (typeof value !== "string") {
    errors.push(issue(field + " must be a JSON object", field));
    return {};
  }
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid object");
    }
    return parsed;
  } catch {
    errors.push(issue(field + " must contain valid JSON", field));
    return {};
  }
}

function validateRegistration(body = {}) {
  const errors = [];
  const name = body.name || body.schoolName;
  const abbreviation = body.abbreviation || body.schoolAbbreviation;
  const proprietorFullName = body.proprietorFullName ||
    (body.proprietor && body.proprietor.fullName);
  const proprietorEmail = body.proprietorEmail ||
    (body.proprietor && body.proprietor.email);
  const proprietorPhoneNumber = body.proprietorPhoneNumber ||
    (body.proprietor && body.proprietor.phoneNumber);
  const phoneNumber = body.phoneNumber || body.schoolPhoneNumber;
  const schoolEmail = body.email || body.schoolEmail;

  if (typeof name !== "string" || !name.trim() || name.trim().length > 160) {
    errors.push(issue("School name is required and must not exceed 160 characters", "name"));
  }
  if (typeof abbreviation !== "string" || !abbreviation.trim() || abbreviation.trim().length > 20) {
    errors.push(issue("School abbreviation is required and must not exceed 20 characters", "abbreviation"));
  }
  if (typeof phoneNumber !== "string" || !PHONE.test(phoneNumber.trim())) {
    errors.push(issue("A valid school phone number is required", "phoneNumber"));
  }
  if (
    typeof proprietorFullName !== "string" ||
    !proprietorFullName.trim() ||
    proprietorFullName.trim().length > 160
  ) {
    errors.push(issue("Proprietor full name is required", "proprietorFullName"));
  }
  if (typeof proprietorEmail !== "string" || !EMAIL.test(proprietorEmail.trim())) {
    errors.push(issue("A valid proprietor email is required", "proprietorEmail"));
  }
  if (
    proprietorPhoneNumber &&
    !PHONE.test(String(proprietorPhoneNumber).trim())
  ) {
    errors.push(issue("Enter a valid proprietor phone number", "proprietorPhoneNumber"));
  }
  if (
    schoolEmail !== undefined &&
    schoolEmail !== null &&
    schoolEmail !== "" &&
    (typeof schoolEmail !== "string" || !EMAIL.test(schoolEmail.trim()))
  ) {
    errors.push(issue("Enter a valid school email when supplied", "email"));
  }

  const location = parseObjectField(body.location, "location", errors);
  const configuration = parseObjectField(body.configuration, "configuration", errors);

  if (body.website) {
    try {
      const websiteUrl = new URL(body.website);
      if (!["http:", "https:"].includes(websiteUrl.protocol)) {
        throw new Error("Unsupported website protocol");
      }
    } catch {
      errors.push(issue("Enter a valid HTTP or HTTPS website URL", "website"));
    }
  }
  if (
    body.alternativePhoneNumber &&
    !PHONE.test(String(body.alternativePhoneNumber).trim())
  ) {
    errors.push(issue("Enter a valid alternative school phone number", "alternativePhoneNumber"));
  }
  if (
    configuration.categories !== undefined &&
    (!Array.isArray(configuration.categories) ||
      configuration.categories.some((category) => !CATEGORIES.includes(category)))
  ) {
    errors.push(issue("Categories must contain supported school categories", "configuration.categories"));
  }
  if (
    configuration.registrationNumber !== undefined &&
    configuration.registrationNumber !== null &&
    (typeof configuration.registrationNumber !== "string" ||
      configuration.registrationNumber.trim().length > 80)
  ) {
    errors.push(issue("Registration number must not exceed 80 characters", "configuration.registrationNumber"));
  }

  const value = {
    name: typeof name === "string" ? name.trim() : name,
    abbreviation: typeof abbreviation === "string" ? abbreviation.trim().toUpperCase() : abbreviation,
    schoolType: typeof body.schoolType === "string" ? body.schoolType.trim() : undefined,
    email: typeof schoolEmail === "string" && schoolEmail.trim()
      ? schoolEmail.trim().toLowerCase()
      : null,
    phoneNumber: typeof phoneNumber === "string" ? phoneNumber.trim() : phoneNumber,
    alternativePhoneNumber: body.alternativePhoneNumber || null,
    website: body.website || null,
    location,
    configuration: {
      categories: Array.isArray(configuration.categories) ? configuration.categories : [],
      academicStructure: configuration.academicStructure || [],
      academicSession: configuration.academicSession,
      timezone: configuration.timezone || "Africa/Lagos",
      registrationNumber: configuration.registrationNumber || null,
    },
    proprietor: {
      fullName: typeof proprietorFullName === "string" ? proprietorFullName.trim() : proprietorFullName,
      email: typeof proprietorEmail === "string" ? proprietorEmail.trim().toLowerCase() : proprietorEmail,
      phoneNumber: proprietorPhoneNumber ? String(proprietorPhoneNumber).trim() : null,
    },
  };

  return errors.length
    ? { value, error: { details: errors } }
    : { value };
}

const registrationSchema = {
  validate(input) {
    return validateRegistration(input || {});
  },
};


const verificationSchema = {
  validate(input = {}) {
    const errors = [];
    const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    const otp = typeof input.otp === "string" ? input.otp.trim() : "";
    if (!EMAIL.test(email)) errors.push(issue("A valid email is required", "email"));
    if (!/^\d{6}$/.test(otp)) errors.push(issue("A six-digit verification code is required", "otp"));
    const value = { email, otp };
    return errors.length ? { value, error: { details: errors } } : { value };
  },
};

const resendVerificationSchema = {
  validate(input = {}) {
    const errors = [];
    const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    if (!EMAIL.test(email)) errors.push(issue("A valid email is required", "email"));
    const value = { email };
    return errors.length ? { value, error: { details: errors } } : { value };
  },
};

module.exports = { registrationSchema, verificationSchema, resendVerificationSchema, validateRegistration };
