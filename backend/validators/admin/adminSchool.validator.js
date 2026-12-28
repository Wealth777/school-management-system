const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9][0-9\s().-]{6,23}$/;
const CATEGORIES = ["nursery", "primary", "jss", "sss"];
const { validateSchoolSlug } = require("../../utils/schoolIdentity.js");
const issue = (message, field) => ({ message, path: field ? [field] : [] });

function validateCreateSchool(body = {}) {
  const errors = [];
  if (!body || typeof body !== "object" || Array.isArray(body)) return { errors: [issue("Request body must be an object")] };
  const allowed = ["name","abbreviation","schoolType","email","phoneNumber","alternativePhoneNumber","website","logoUrl","location","proprietor","configuration","administrator"];
  Object.keys(body).forEach((key) => { if (!allowed.includes(key)) errors.push(issue("Unexpected field", key)); });
  if (typeof body.abbreviation !== "string" || !body.abbreviation.trim() || body.abbreviation.trim().length > 20) errors.push(issue("A school abbreviation between 1 and 20 characters is required", "abbreviation"));
  if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 160) errors.push(issue("School name is required and must not exceed 160 characters", "name"));
  if (body.email !== undefined && body.email !== null && body.email !== "" && (typeof body.email !== "string" || !EMAIL.test(body.email.trim()))) errors.push(issue("Enter a valid school email when supplied", "email"));
  if (typeof body.phoneNumber !== "string" || !PHONE.test(body.phoneNumber.trim())) errors.push(issue("A valid school phone number is required", "phoneNumber"));
  for (const key of ["website", "logoUrl"]) if (body[key] !== undefined && body[key] !== "" && (typeof body[key] !== "string" || !/^https?:\/\//i.test(body[key]))) errors.push(issue("Enter a valid HTTP or HTTPS URL", key));
  const location = body.location || {};
  const proprietor = body.proprietor || {};
  const configuration = body.configuration || {};
  const administrator = body.administrator || {};
  if (body.location !== undefined && (typeof body.location !== "object" || Array.isArray(body.location))) errors.push(issue("Location must be an object", "location"));
  if (body.proprietor !== undefined && (typeof body.proprietor !== "object" || Array.isArray(body.proprietor))) errors.push(issue("Proprietor must be an object", "proprietor"));
  if (body.configuration !== undefined && (typeof body.configuration !== "object" || Array.isArray(body.configuration))) errors.push(issue("Configuration must be an object", "configuration"));
  if (body.administrator !== undefined && (typeof body.administrator !== "object" || Array.isArray(body.administrator))) errors.push(issue("Administrator must be an object", "administrator"));
  if (proprietor.email && !EMAIL.test(String(proprietor.email).trim())) errors.push(issue("Enter a valid proprietor email", "proprietor.email"));
  if (administrator.email && !EMAIL.test(String(administrator.email).trim())) errors.push(issue("Enter a valid administrator email", "administrator.email"));
  if (administrator.fullName !== undefined && (typeof administrator.fullName !== "string" || !administrator.fullName.trim() || administrator.fullName.trim().length > 160)) errors.push(issue("Administrator full name is required when administrator details are supplied", "administrator.fullName"));
  if (administrator.phoneNumber && !PHONE.test(String(administrator.phoneNumber).trim())) errors.push(issue("Enter a valid administrator phone number", "administrator.phoneNumber"));
  if (!((administrator.fullName && administrator.email) || (proprietor.fullName && proprietor.email))) errors.push(issue("Provide the initial administrator full name and email, directly or through proprietor details", "administrator"));
  if (configuration.categories !== undefined && (!Array.isArray(configuration.categories) || !configuration.categories.length || configuration.categories.some((c) => !CATEGORIES.includes(c)))) errors.push(issue("Categories must contain one or more supported school categories", "configuration.categories"));
  const value = {
    name: typeof body.name === "string" ? body.name.trim() : body.name,
    abbreviation: typeof body.abbreviation === "string" ? body.abbreviation.trim().toUpperCase() : body.abbreviation,
    schoolType: body.schoolType,
    email: typeof body.email === "string" && body.email.trim() ? body.email.trim().toLowerCase() : null,
    phoneNumber: typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : body.phoneNumber,
    alternativePhoneNumber: body.alternativePhoneNumber,
    website: body.website,
    logoUrl: body.logoUrl,
    location, proprietor,
    configuration: {
      categories: configuration.categories || [],
      academicStructure: configuration.academicStructure || [],
      academicSession: configuration.academicSession,
      timezone: configuration.timezone || "Africa/Lagos",
      registrationNumber: configuration.registrationNumber,
    },
    administrator: {
      fullName: administrator.fullName,
      email: typeof administrator.email === "string" ? administrator.email.trim().toLowerCase() : administrator.email,
      phoneNumber: administrator.phoneNumber,
    },
  };
  return { value, errors };
}

function makeSchema(fn) {
  return { validate(input) {
    const result = fn(input);
    return result.errors.length ? { value: result.value, error: { details: result.errors } } : { value: result.value };
  } };
}

function validateSlugParams(params = {}) {
  const errors = [];
  try { validateSchoolSlug(params.slug); } catch (error) { errors.push(issue(error.message, "slug")); }
  return { value: { slug: params.slug }, errors };
}
function validateUpdateSlug(body = {}) {
  const errors = [];
  let schoolSlug;
  try { schoolSlug = validateSchoolSlug(body.schoolSlug); } catch (error) { errors.push(issue(error.message, "schoolSlug")); }
  return { value: { schoolSlug }, errors };
}
function validateSchoolId(params = {}) {
  return { value: params, errors: params.schoolId ? [] : [issue("School identifier is required", "schoolId")] };
}
function validateReason(body = {}) {
  const errors = [];
  if (typeof body.reason !== "string" || !body.reason.trim() || body.reason.trim().length > 1000) errors.push(issue("A reason between 1 and 1000 characters is required", "reason"));
  return { value: { reason: typeof body.reason === "string" ? body.reason.trim() : "" }, errors };
}
function validateReconsider(body = {}) {
  const errors = [];
  if (!["pending", "approved"].includes(body.registrationStatus)) errors.push(issue("registrationStatus must be pending or approved", "registrationStatus"));
  if (body.reason !== undefined && (typeof body.reason !== "string" || body.reason.trim().length > 1000)) errors.push(issue("Reason must not exceed 1000 characters", "reason"));
  return { value: { registrationStatus: body.registrationStatus, reason: body.reason && body.reason.trim() }, errors };
}
function validateListQuery(query = {}) {
  const errors = [];
  const page = Number(query.page || 1), limit = Number(query.limit || 20);
  if (!Number.isInteger(page) || page < 1) errors.push(issue("page must be a positive integer", "page"));
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) errors.push(issue("limit must be between 1 and 100", "limit"));
  if (query.registrationStatus && !["pending","approved","rejected"].includes(query.registrationStatus)) errors.push(issue("Invalid registrationStatus", "registrationStatus"));
  if (query.status && !["active","suspended","deactivated"].includes(query.status)) errors.push(issue("Invalid status", "status"));
  if (query.registrationSource && !["self_registration","admin_created"].includes(query.registrationSource)) errors.push(issue("Invalid registrationSource", "registrationSource"));
  if (query.proprietorOnboardingStatus && !["not_required","pending","awaiting_verification","completed","blocked"].includes(query.proprietorOnboardingStatus)) errors.push(issue("Invalid proprietorOnboardingStatus", "proprietorOnboardingStatus"));
  if (query.category && !CATEGORIES.includes(query.category)) errors.push(issue("Invalid category", "category"));
  if (query.sortBy && !["createdAt","name","updatedAt"].includes(query.sortBy)) errors.push(issue("Invalid sortBy", "sortBy"));
  if (query.sortOrder && !["asc","desc"].includes(query.sortOrder)) errors.push(issue("sortOrder must be asc or desc", "sortOrder"));
  return { value: { ...query, page, limit }, errors };
}
function validateActivityQuery(query = {}) {
  const base = validateListQuery({ page: query.page, limit: query.limit });
  const errors = [...base.errors];
  for (const field of ["from","to"]) if (query[field] && Number.isNaN(new Date(query[field]).getTime())) errors.push(issue("Enter a valid date", field));
  return { value: { ...base.value, action: query.action, from: query.from, to: query.to, sortOrder: query.sortOrder === "asc" ? "asc" : "desc" }, errors };
}
module.exports = {
  createSchoolSchema: makeSchema(validateCreateSchool),
  schoolIdSchema: makeSchema(validateSchoolId),
  slugParamsSchema: makeSchema(validateSlugParams),
  updateSlugSchema: makeSchema(validateUpdateSlug),
  reasonSchema: makeSchema(validateReason),
  reconsiderSchema: makeSchema(validateReconsider),
  listSchoolsSchema: makeSchema(validateListQuery),
  activitiesSchema: makeSchema(validateActivityQuery),
};
