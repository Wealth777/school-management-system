const { buildPortalUrl } = require("../../utils/schoolIdentity.js");

function iso(value) {
  return value ? new Date(value).toISOString() : null;
}

function toSchoolSummaryDTO(school) {
  if (!school) return null;
  return {
    id: String(school._id),
    schoolId: school.schoolId,
    name: school.name,
    abbreviation: school.abbreviation || null,
    schoolSlug: school.schoolSlug || null,
    portalUrl: school.portalUrl || (school.schoolSlug ? buildPortalUrl(school.schoolSlug) : null),
    schoolType: school.schoolType || null,
    proprietorId: school.proprietorId ? String(school.proprietorId) : null,
    email: school.email || null,
    phoneNumber: school.phoneNumber,
    status: school.status,
    registrationStatus: school.registrationStatus,
    registrationSource: school.registrationSource,
    proprietorOnboarding: school.proprietorOnboarding ? { status: school.proprietorOnboarding.status, invitedEmail: school.proprietorOnboarding.invitedEmail || null, startedAt: iso(school.proprietorOnboarding.startedAt), completedAt: iso(school.proprietorOnboarding.completedAt), blockedAt: iso(school.proprietorOnboarding.blockedAt), blockedReason: school.proprietorOnboarding.blockedReason || null } : { status: "not_required" },
    categories: school.configuration && school.configuration.categories || [],
    country: school.location && school.location.country || null,
    state: school.location && school.location.state || null,
    createdAt: iso(school.createdAt),
    updatedAt: iso(school.updatedAt),
  };
}

function toSchoolDetailsDTO(school, administrator = null, activitySummary = null) {
  if (!school) return null;
  return {
    ...toSchoolSummaryDTO(school),
    alternativePhoneNumber: school.alternativePhoneNumber || null,
    website: school.website || null,
    logoUrl: school.logoUrl || null,
    location: school.location || {},
    proprietor: school.proprietor || {},
    configuration: school.configuration || {},
    schoolSlugHistory: (school.schoolSlugHistory || []).map((entry) => ({
      previousSlug: entry.previousSlug,
      newSlug: entry.newSlug,
      actorId: entry.actorId ? String(entry.actorId) : null,
      changedAt: iso(entry.changedAt),
    })),
    review: {
      reviewedBy: school.reviewedBy ? String(school.reviewedBy) : null,
      reviewedAt: iso(school.reviewedAt),
      rejectionReason: school.rejectionReason || null,
      history: (school.reviewHistory || []).map((entry) => ({
        from: entry.from || null,
        to: entry.to,
        actorId: entry.actorId ? String(entry.actorId) : null,
        reason: entry.reason || null,
        at: iso(entry.at),
      })),
    },
    operations: {
      suspendedBy: school.suspendedBy ? String(school.suspendedBy) : null,
      suspendedAt: iso(school.suspendedAt),
      suspensionReason: school.suspensionReason || null,
      deactivatedBy: school.deactivatedBy ? String(school.deactivatedBy) : null,
      deactivatedAt: iso(school.deactivatedAt),
      deactivationReason: school.deactivationReason || null,
      activatedBy: school.activatedBy ? String(school.activatedBy) : null,
      activatedAt: iso(school.activatedAt),
    },
    administrator: administrator ? {
      id: String(administrator._id),
      fullName: administrator.fullName,
      email: administrator.email,
      phoneNumber: administrator.phoneNumber || null,
      role: administrator.role,
      status: administrator.status,
    } : null,
    activitySummary,
  };
}

function toSchoolActivityDTO(activity) {
  return {
    id: String(activity._id),
    schoolId: activity.schoolId ? String(activity.schoolId) : null,
    actorId: activity.actorId ? String(activity.actorId) : null,
    actorRole: activity.actorRole,
    action: activity.action,
    description: activity.description,
    metadata: activity.metadata || {},
    ipAddress: activity.ipAddress || null,
    userAgent: activity.userAgent || null,
    createdAt: iso(activity.createdAt),
  };
}

function toSchoolStatisticsDTO(stats) {
  return {
    totalSchools: stats.totalSchools || 0,
    activeSchools: stats.activeSchools || 0,
    suspendedSchools: stats.suspendedSchools || 0,
    deactivatedSchools: stats.deactivatedSchools || 0,
    pendingRegistrations: stats.pendingRegistrations || 0,
    approvedRegistrations: stats.approvedRegistrations || 0,
    rejectedRegistrations: stats.rejectedRegistrations || 0,
    selfRegisteredSchools: stats.selfRegisteredSchools || 0,
    adminCreatedSchools: stats.adminCreatedSchools || 0,
    registeredThisMonth: stats.registeredThisMonth || 0,
  };
}

module.exports = { toSchoolSummaryDTO, toSchoolDetailsDTO, toSchoolActivityDTO, toSchoolStatisticsDTO };
