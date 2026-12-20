const REQUIRED_PROFILE_FIELDS = [
  "firstName", "lastName", "phoneNumber", "residentialAddress",
  "city", "state", "country", "jobTitle", "biography",
];

function isProfileComplete(profile = {}) {
  return REQUIRED_PROFILE_FIELDS.every((field) =>
    typeof profile[field] === "string" && profile[field].trim().length > 0
  );
}

function serializeAdmin(admin) {
  const profile = admin.profile && typeof admin.profile.toObject === "function"
    ? admin.profile.toObject()
    : (admin.profile || {});
  return {
    id: String(admin._id),
    fullName: admin.fullName,
    email: admin.email,
    role: admin.role,
    status: admin.status,
    profile,
    profileCompleted: isProfileComplete(profile),
    lastLoginAt: admin.lastLoginAt || null,
    profileUpdatedAt: admin.profileUpdatedAt || null,
    createdAt: admin.createdAt,
    updatedAt: admin.updatedAt,
  };
}

module.exports = { REQUIRED_PROFILE_FIELDS, isProfileComplete, serializeAdmin };
