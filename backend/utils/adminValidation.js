const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9][0-9\s().-]{6,23}$/;
const URL_RE = /^https?:\/\//i;
const PROFILE_FIELDS = new Set([
  "firstName", "middleName", "lastName", "displayName", "profilePictureUrl",
  "gender", "dateOfBirth", "phoneNumber", "alternativePhoneNumber",
  "residentialAddress", "city", "state", "country", "postalCode",
  "jobTitle", "biography", "organizationName", "linkedInUrl", "personalWebsiteUrl",
]);
const LIMITS = {
  firstName: 80, middleName: 80, lastName: 80, displayName: 120,
  profilePictureUrl: 2048, phoneNumber: 25, alternativePhoneNumber: 25,
  residentialAddress: 300, city: 100, state: 100, country: 100,
  postalCode: 20, jobTitle: 120, biography: 2000, organizationName: 160,
  linkedInUrl: 2048, personalWebsiteUrl: 2048,
};
const issue = (message, field) => ({ message, path: field ? [field] : [] });
function validateLogin(body = {}) {
  const errors = [];
  if (!body || typeof body !== "object" || Array.isArray(body)) return { errors: [issue("Request body must be an object")] };
  for (const key of Object.keys(body)) if (!["email", "password"].includes(key)) errors.push(issue("Unexpected field", key));
  if (typeof body.email !== "string" || !EMAIL_RE.test(body.email.trim())) errors.push(issue("A valid email address is required", "email"));
  if (typeof body.password !== "string" || body.password.length < 1 || body.password.length > 128) errors.push(issue("Password is required", "password"));
  return { value: { email: typeof body.email === "string" ? body.email.trim().toLowerCase() : body.email, password: body.password }, errors };
}
function validUrl(value) {
  try { const parsed = new URL(value); return ["http:", "https:"].includes(parsed.protocol); }
  catch { return false; }
}
function validateProfilePatch(body = {}) {
  const errors = [];
  if (!body || typeof body !== "object" || Array.isArray(body)) return { errors: [issue("Request body must be an object")] };
  const keys = Object.keys(body);
  if (!keys.length) errors.push(issue("Provide at least one profile field to update"));
  for (const key of keys) if (!PROFILE_FIELDS.has(key)) errors.push(issue("Field is not editable", key));
  const value = {};
  for (const [key, raw] of Object.entries(body)) {
    if (!PROFILE_FIELDS.has(key)) continue;
    if (raw === null) { value[key] = null; continue; }
    if (key === "gender") {
      if (!["male", "female", "other", "prefer_not_to_say"].includes(raw)) errors.push(issue("Invalid gender value", key));
      else value[key] = raw;
      continue;
    }
    if (key === "dateOfBirth") {
      const date = new Date(raw);
      if (typeof raw !== "string" || !raw.trim() || Number.isNaN(date.getTime()) || date > new Date()) errors.push(issue("Enter a valid date of birth that is not in the future", key));
      else value[key] = date;
      continue;
    }
    if (typeof raw !== "string") { errors.push(issue("Value must be a string", key)); continue; }
    const normalized = raw.trim();
    if (normalized.length > (LIMITS[key] || 2048)) errors.push(issue("Value exceeds the allowed length", key));
    if (["phoneNumber", "alternativePhoneNumber"].includes(key) && normalized && !PHONE_RE.test(normalized)) errors.push(issue("Enter a valid phone number", key));
    if (["profilePictureUrl", "linkedInUrl", "personalWebsiteUrl"].includes(key) && normalized && (!URL_RE.test(normalized) || !validUrl(normalized))) errors.push(issue("Enter a valid HTTP or HTTPS URL", key));
    value[key] = normalized;
  }
  return { value, errors };
}
function makeSchema(validator) {
  return { validate(input) {
    const result = validator(input);
    return result.errors.length ? { value: result.value, error: { details: result.errors } } : { value: result.value };
  } };
}
module.exports = { validateLogin, validateProfilePatch, loginSchema: makeSchema(validateLogin), profilePatchSchema: makeSchema(validateProfilePatch) };
