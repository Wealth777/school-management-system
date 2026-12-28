const crypto = require("node:crypto");
const mongoose = require("mongoose");
const School = require("../../models/School.js");
const SchoolAdmin = require("../../models/SchoolAdmin.js");
const SchoolActivity = require("../../models/SchoolActivity.js");
const ProprietorOnboarding = require("../school/proprietorOnboarding.service.js");
const AppError = require("../../utils/AppError.js");
const { generateSchoolIdentity } = require("../shared/schoolIdentity/schoolIdentity.service.js");
const {
  toSchoolSummaryDTO,
  toSchoolDetailsDTO,
  toSchoolActivityDTO,
  toSchoolStatisticsDTO,
} = require("../../dtos/admin/adminSchool.dto.js");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const actorId = (admin) => admin && admin._id;

const schoolIdentifierQuery = (identifier) =>
  mongoose.isValidObjectId(identifier)
    ? { _id: identifier }
    : { schoolId: identifier };

const auditContext = (req) => ({
  ipAddress: req.ip,
  userAgent: req.get
    ? req.get("user-agent")
    : req.headers && req.headers["user-agent"],
});

async function writeActivity({
  schoolId,
  admin,
  action,
  description,
  metadata = {},
  req,
  session,
}) {
  const [activity] = await SchoolActivity.create(
    [
      {
        schoolId: schoolId || null,
        actorId: actorId(admin),
        actorModel: "Admin",
        actorRole: "platform_owner",
        action,
        description,
        metadata,
        ...auditContext(req || {}),
      },
    ],
    session ? { session } : {},
  );
  return activity;
}

async function createSchool(input, admin, req) {
  const administrator = input.administrator || {};
  const proprietor = input.proprietor || {};
  const adminName = administrator.fullName || proprietor.fullName;
  const adminEmail = administrator.email || proprietor.email;

  if (!adminName || !adminEmail) {
    throw new AppError(
      "Provide initial administrator details or proprietor name and email to create the administrator account",
      422,
    );
  }

  const { schoolSlug, portalUrl } = await generateSchoolIdentity(input.abbreviation);
  const schoolId = "SCH-" + crypto.randomBytes(6).toString("hex").toUpperCase();
  const setupToken = crypto.randomBytes(32).toString("base64url");
  const setupTokenHash = crypto
    .createHash("sha256")
    .update(setupToken)
    .digest("hex");

  const setupTokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const session = await mongoose.startSession();

  let school, schoolAdministrator, proprietorInvitation;

  try {
    await session.withTransaction(async () => {
      school = (
        await School.create(
          [
            {
              schoolId,
              name: input.name,
              abbreviation: input.abbreviation,
              schoolSlug,
              portalUrl,
              schoolType: input.schoolType,
              email: input.email,
              phoneNumber: input.phoneNumber,
              alternativePhoneNumber: input.alternativePhoneNumber,
              website: input.website,
              logoUrl: input.logoUrl,
              location: input.location,
              proprietor: input.proprietor,
              proprietorOnboarding: { status: proprietor.email ? "pending" : "not_required", invitedEmail: proprietor.email ? String(proprietor.email).trim().toLowerCase() : null },
              configuration: input.configuration,
              registrationSource: "admin_created",
              registrationStatus: "pending",
              status: "active",
              createdBy: actorId(admin),
            },
          ],
          { session },
        )
      )[0];

      if (proprietor.email) proprietorInvitation = await ProprietorOnboarding.createInvitation(school, admin, req, session);

      schoolAdministrator = (
        await SchoolAdmin.create(
          [
            {
              schoolId: school._id,
              fullName: adminName.trim(),
              email: adminEmail.trim().toLowerCase(),
              phoneNumber: administrator.phoneNumber || proprietor.phoneNumber,
              role: "school_admin",
              status: "invited",
              setupTokenHash,
              setupTokenExpiresAt,
            },
          ],
          { session },
        )
      )[0];

      await writeActivity({
        schoolId: school._id,
        admin,
        action: "school.created",
        description: "School created by the platform owner",
        metadata: {
          schoolId: school.schoolId,
          registrationSource: school.registrationSource,
        },
        req,
        session,
      });

      await writeActivity({
        schoolId: school._id,
        admin,
        action: "school_admin.invited",
        description: "Initial school administrator account invitation created",
        metadata: {
          email: schoolAdministrator.email,
          status: schoolAdministrator.status,
        },
        req,
        session,
      });
    });
  } catch (error) {
    if (error && error.code === 11000 && (error.keyPattern?.schoolSlug || error.keyValue?.schoolSlug)) {
      throw new AppError("This school portal address is unavailable. Choose another abbreviation.", 409);
    }
    throw error;
  } finally {
    await session.endSession();
  }
  const invitationDeliveryStatus = proprietorInvitation ? await ProprietorOnboarding.deliverInvitation(school, proprietorInvitation) : "not_configured";
  return {
    school: toSchoolDetailsDTO(school, schoolAdministrator),
    proprietorOnboarding: { status: proprietorInvitation ? "pending" : "not_required", invitationDeliveryStatus, expiresAt: proprietorInvitation ? proprietorInvitation.expiresAt.toISOString() : null },
    administratorSetup: {
      status: "invited",
      method: "manual_secure_link",
      setupToken,
      expiresAt: setupTokenExpiresAt.toISOString(),
    },
  };
}

async function listSchools(query = {}) {
  const filter = {};

  if (query.registrationStatus)
    filter.registrationStatus = query.registrationStatus;

  if (query.status) filter.status = query.status;

  if (query.registrationSource)
    filter.registrationSource = query.registrationSource;

  if (query.proprietorOnboardingStatus)
    filter["proprietorOnboarding.status"] = query.proprietorOnboardingStatus;

  if (query.category) filter["configuration.categories"] = query.category;

  if (query.country)
    filter["location.country"] = new RegExp(
      "^" + escapeRegex(query.country) + "$",
      "i",
    );

  if (query.state)
    filter["location.state"] = new RegExp(
      "^" + escapeRegex(query.state) + "$",
      "i",
    );

  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(query.to);
  }

  if (query.search) {
    const pattern = new RegExp(escapeRegex(String(query.search).trim()), "i");
    filter.$or = [
      { name: pattern },
      { schoolSlug: pattern },
      { email: pattern },
      { schoolId: pattern },
      { phoneNumber: pattern },
      { "configuration.registrationNumber": pattern },
      { "proprietor.fullName": pattern },
      { "proprietor.email": pattern },
    ];
  }

  const page = query.page || 1,
    limit = query.limit || 20;

  const sort = {
    [query.sortBy || "createdAt"]: query.sortOrder === "asc" ? 1 : -1,
  };

  const [items, total] = await Promise.all([
    School.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    School.countDocuments(filter),
  ]);
  return {
    items: items.map(toSchoolSummaryDTO),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

async function getSchool(schoolObjectId) {
  const school = await School.findOne(
    schoolIdentifierQuery(schoolObjectId),
  ).lean();

  if (!school) throw new AppError("School not found", 404);

  const [administrator, activityCount, latestActivity] = await Promise.all([
    SchoolAdmin.findOne({ schoolId: school._id })
      .select("fullName email phoneNumber role status")
      .lean(),
    SchoolActivity.countDocuments({ schoolId: school._id }),
    SchoolActivity.findOne({ schoolId: school._id })
      .sort({ createdAt: -1 })
      .select("action createdAt")
      .lean(),
  ]);
  return toSchoolDetailsDTO(school, administrator, {
    total: activityCount,
    latest: latestActivity || null,
  });
}

async function changeRegistration(
  schoolObjectId,
  registrationStatus,
  admin,
  reason,
  req,
) {
  const session = await mongoose.startSession();

  let school;

  try {
    await session.withTransaction(async () => {
      school = await School.findOne(
        schoolIdentifierQuery(schoolObjectId),
      ).session(session);

      if (!school) throw new AppError("School not found", 404);

      if (
        school.registrationStatus === "rejected" &&
        registrationStatus === "approved"
      ) {
        // Explicit approval after rejection is permitted only through reconsideration.
        throw new AppError(
          "Use the reconsideration operation before approving a rejected registration",
          409,
        );
      }

      if (registrationStatus === "rejected" && !reason)
        throw new AppError("A rejection reason is required", 422);

      const previous = school.registrationStatus;

      school.registrationStatus = registrationStatus;
      school.reviewedBy = actorId(admin);
      school.reviewedAt = new Date();
      school.rejectionReason = registrationStatus === "rejected" ? reason : null;
      school.reviewHistory.push({
        from: previous,
        to: registrationStatus,
        actorId: actorId(admin),
        reason,
      });

      await school.save({ session });

      await writeActivity({
        schoolId: school._id,
        admin,
        action:
          registrationStatus === "approved"
            ? "school.approved"
            : "school.rejected",
        description:
          registrationStatus === "approved"
            ? "School registration approved"
            : "School registration rejected",
        metadata: {
          previousStatus: previous,
          registrationStatus,
          reason: reason || null,
        },
        req,
        session,
      });
    });
  } finally {
    await session.endSession();
  }
  return toSchoolDetailsDTO(school);
}

async function reconsiderSchool(
  schoolObjectId,
  registrationStatus,
  reason,
  admin,
  req,
) {
  const session = await mongoose.startSession();

  let school;

  try {
    await session.withTransaction(async () => {
      school = await School.findOne(
        schoolIdentifierQuery(schoolObjectId),
      ).session(session);

      if (!school) throw new AppError("School not found", 404);

      if (school.registrationStatus !== "rejected")
        throw new AppError(
          "Only rejected registrations can be reconsidered",
          409,
        );

      const previous = school.registrationStatus;

      school.registrationStatus = registrationStatus;
      school.reviewedBy = actorId(admin);
      school.reviewedAt = new Date();
      school.rejectionReason = null;
      school.reviewHistory.push({
        from: previous,
        to: registrationStatus,
        actorId: actorId(admin),
        reason: reason || "Registration reconsidered",
      });

      await school.save({ session });

      await writeActivity({
        schoolId: school._id,
        admin,
        action: "school.reconsidered",
        description: "School registration status reconsidered",
        metadata: {
          previousStatus: previous,
          registrationStatus,
          reason: reason || null,
        },
        req,
        session,
      });
    });
  } finally {
    await session.endSession();
  }
  return toSchoolDetailsDTO(school);
}

async function changeOperationalStatus(
  schoolObjectId,
  status,
  reason,
  admin,
  req,
) {
  const session = await mongoose.startSession();

  let school;

  try {
    await session.withTransaction(async () => {
      school = await School.findOne(
        schoolIdentifierQuery(schoolObjectId),
      ).session(session);

      if (!school) throw new AppError("School not found", 404);

      if (status !== "active" && !reason)
        throw new AppError("A reason is required for this operation", 422);

      school.status = status;
      if (status === "active") {
        school.activatedBy = actorId(admin);
        school.activatedAt = new Date();
        school.suspendedBy = null;
        school.suspendedAt = null;
        school.suspensionReason = null;
        school.deactivatedBy = null;
        school.deactivatedAt = null;
        school.deactivationReason = null;
      } else if (status === "suspended") {
        school.suspendedBy = actorId(admin);
        school.suspendedAt = new Date();
        school.suspensionReason = reason;
      } else {
        school.deactivatedBy = actorId(admin);
        school.deactivatedAt = new Date();
        school.deactivationReason = reason;
      };

      await school.save({ session });

      await writeActivity({
        schoolId: school._id,
        admin,
        action: "school." + status,
        description: "School operational status changed to " + status,
        metadata: {
          status,
          reason: reason || null,
          registrationStatus: school.registrationStatus,
        },
        req,
        session,
      });
    });
  } finally {
    await session.endSession();
  }
  return toSchoolDetailsDTO(school);
}

async function getSchoolActivities(schoolObjectId, query = {}) {
  const school = await School.findOne(
    schoolIdentifierQuery(schoolObjectId),
  ).select("_id");

  if (!school) throw new AppError("School not found", 404);
  return getActivities({ ...query, schoolId: school._id });
}

async function getActivities(query = {}) {
  const filter = {};

  if (query.schoolId) filter.schoolId = query.schoolId;

  if (query.action) filter.action = query.action;

  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(query.to);
  };

  const page = query.page || 1,
    limit = query.limit || 20;

  const sort = { createdAt: query.sortOrder === "asc" ? 1 : -1 };

  const [rows, total] = await Promise.all([
    SchoolActivity.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    SchoolActivity.countDocuments(filter),
  ]);

  return {
    items: rows.map(toSchoolActivityDTO),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

async function checkSchoolSlugAvailability(requestedSlug) {
  const schoolSlug = validateSchoolSlug(requestedSlug);
  const existing = await School.findOne({ schoolSlug }).select("_id");
  return { schoolSlug, available: !existing, portalUrl: buildPortalUrl(schoolSlug) };
}

async function updateSchoolSlug(schoolObjectId, requestedSlug, admin, req) {
  const schoolSlug = validateSchoolSlug(requestedSlug);
  const session = await mongoose.startSession();
  let school;
  try {
    await session.withTransaction(async () => {
      school = await School.findOne(schoolIdentifierQuery(schoolObjectId)).session(session);
      if (!school) throw new AppError("School not found", 404);
      const previousSlug = school.schoolSlug;
      if (previousSlug === schoolSlug) return;
      school.schoolSlug = schoolSlug;
      school.schoolSlugHistory.push({ previousSlug: previousSlug || "unassigned", newSlug: schoolSlug, actorId: actorId(admin) });
      await school.save({ session });
      await writeActivity({
        schoolId: school._id,
        admin,
        action: "school.slug_changed",
        description: "School portal subdomain changed",
        metadata: { previousSlug: previousSlug || null, newSlug: schoolSlug, portalUrl: buildPortalUrl(schoolSlug) },
        req,
        session,
      });
    });
  } catch (error) {
    if (error && error.code === 11000 && (error.keyPattern?.schoolSlug || error.keyValue?.schoolSlug)) {
      throw new AppError("This school portal address is unavailable. Choose another slug.", 409);
    }
    throw error;
  } finally {
    await session.endSession();
  }
  return { ...toSchoolDetailsDTO(school), portalUrl: buildPortalUrl(school.schoolSlug) };
}

async function getStatistics() {
  const start = new Date();

  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  const [result] = await School.aggregate([
    {
      $facet: {
        totals: [{ $count: "count" }],
        statuses: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        reviews: [
          { $group: { _id: "$registrationStatus", count: { $sum: 1 } } },
        ],
        sources: [
          { $group: { _id: "$registrationSource", count: { $sum: 1 } } },
        ],
        month: [
          { $match: { createdAt: { $gte: start } } },
          { $count: "count" },
        ],
      },
    },
  ]);

  const count = (rows, key) => (rows.find((row) => row._id === key) || {}).count || 0;
  
  return toSchoolStatisticsDTO({
    totalSchools: result.totals[0] ? result.totals[0].count : 0,
    activeSchools: count(result.statuses, "active"),
    suspendedSchools: count(result.statuses, "suspended"),
    deactivatedSchools: count(result.statuses, "deactivated"),
    pendingRegistrations: count(result.reviews, "pending"),
    approvedRegistrations: count(result.reviews, "approved"),
    rejectedRegistrations: count(result.reviews, "rejected"),
    selfRegisteredSchools: count(result.sources, "self_registration"),
    adminCreatedSchools: count(result.sources, "admin_created"),
    registeredThisMonth: result.month[0] ? result.month[0].count : 0,
  });
}

module.exports = {
  createSchool,
  listSchools,
  getSchool,
  changeRegistration,
  reconsiderSchool,
  changeOperationalStatus,
  getSchoolActivities,
  getActivities,
  getStatistics,
  checkSchoolSlugAvailability,
  updateSchoolSlug,
  getProprietorOnboardingStatus: ProprietorOnboarding.adminStatus,
  regenerateProprietorInvitation: ProprietorOnboarding.regenerateInvitation,
  invalidateProprietorInvitation: ProprietorOnboarding.invalidateInvitation,
  setProprietorOnboardingBlocked: ProprietorOnboarding.setBlocked,
};
