const { isProfileComplete } = require("../utils/adminProfile.js");

const PROFILE_FIELDS = [
  "firstName", "middleName", "lastName", "displayName", "profilePictureUrl",
  "gender", "dateOfBirth", "phoneNumber", "alternativePhoneNumber",
  "residentialAddress", "city", "state", "country", "postalCode", "jobTitle",
  "biography", "organizationName", "linkedInUrl", "personalWebsiteUrl",
];

function toISOStringOrNull(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function serializeAdminProfile(profile = {}) {
  const source = typeof profile.toObject === "function" ? profile.toObject() : profile;
  return Object.fromEntries(PROFILE_FIELDS.map((field) => {
    const value = source[field];
    if (value === undefined || value === null || value === "") return [field, null];
    if (field === "dateOfBirth") return [field, toISOStringOrNull(value)];
    return [field, value];
  }));
}

/**
 * Public Admin response DTO.
 * Explicitly allowlists response fields and never exposes password hashes,
 * refresh-token hashes, token versions, or other persistence internals.
 */
function toAdminDTO(admin) {
  if (!admin) return null;

  const profile = serializeAdminProfile(admin.profile || {});
  return {
    id: String(admin._id || admin.id),
    fullName: admin.fullName,
    email: admin.email,
    role: admin.role,
    status: admin.status,
    profile,
    profileCompleted: isProfileComplete(profile),
    lastLoginAt: toISOStringOrNull(admin.lastLoginAt),
    profileUpdatedAt: toISOStringOrNull(admin.profileUpdatedAt),
    createdAt: toISOStringOrNull(admin.createdAt),
    updatedAt: toISOStringOrNull(admin.updatedAt),
  };
}

module.exports = { toAdminDTO, serializeAdminProfile };
