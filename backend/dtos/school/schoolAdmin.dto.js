function toSchoolAdminDTO(admin) {
  if (!admin) return null;
  
  return {
    id: String(admin._id),
    schoolId: String(admin.schoolId),
    fullName: admin.fullName,
    email: admin.email,
    phoneNumber: admin.phoneNumber || null,
    role: admin.role,
    status: admin.status,
    lastLoginAt: admin.lastLoginAt ? new Date(admin.lastLoginAt).toISOString() : null,
    createdAt: admin.createdAt ? new Date(admin.createdAt).toISOString() : null,
  };
}

module.exports = { toSchoolAdminDTO };
