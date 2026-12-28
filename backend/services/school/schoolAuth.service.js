const crypto = require("node:crypto");
const School = require("../../models/School.js");
const SchoolAdmin = require("../../models/SchoolAdmin.js");
const Proprietor = require("../../models/Proprietor.js");
const SchoolActivity = require("../../models/SchoolActivity.js");
const AppError = require("../../utils/AppError.js");
const env = require("../../config/env.js");
const { hashPassword, comparePassword } = require("../../utils/password.js");
const { signAccessToken } = require("../../utils/token.js");
const { toSchoolAdminDTO } = require("../../dtos/school/schoolAdmin.dto.js");

const hashSetupToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");
const schoolAllowed = (school) => {
  if (!school || school.registrationStatus === "rejected" || school.status !== "active") {
    return false;
  }
  if (school.registrationSource === "admin_created") {
    return !school.proprietorOnboarding || !["pending", "awaiting_verification", "blocked"].includes(school.proprietorOnboarding.status);
  }
  if (school.registrationSource === "self_registration") {
    return Boolean(school.proprietorId && school.proprietorId.emailVerifiedAt);
  }
  return true;
};

async function setupAccount({ setupToken, password }, req) {
  if (!req.school) throw new AppError("School tenant context is required", 403);
  if (req.school.registrationSource === "admin_created" && req.school.proprietorOnboarding && ["pending", "awaiting_verification", "blocked"].includes(req.school.proprietorOnboarding.status)) {
    throw new AppError("Complete proprietor onboarding before activating school administrator access", 403);
  }
  const tokenHash = hashSetupToken(setupToken);

  const admin = await SchoolAdmin.findOne({
    setupTokenHash: tokenHash,
    setupTokenExpiresAt: { $gt: new Date() },
    status: "invited",
  }).select("+setupTokenHash");

  if (!admin || String(admin.schoolId) !== String(req.school._id))
    throw new AppError(
      "The setup link is invalid, expired, or already used",
      400,
    );

  const passwordHash = await hashPassword(password);

  const updated = await SchoolAdmin.findOneAndUpdate(
    {
      _id: admin._id,
      setupTokenHash: tokenHash,
      setupTokenExpiresAt: { $gt: new Date() },
      status: "invited",
    },
    {
      $set: { passwordHash, status: "active" },
      $unset: { setupTokenHash: 1, setupTokenExpiresAt: 1 },
    },
    { new: true, runValidators: true },
  );

  if (!updated)
    throw new AppError(
      "The setup link is invalid, expired, or already used",
      400,
    );

  await SchoolActivity.create({
    schoolId: updated.schoolId,
    actorId: updated._id,
    actorModel: "SchoolAdmin",
    actorRole: "school_admin",
    action: "school_admin.setup_completed",
    description: "Initial school administrator completed account setup",
    metadata: {},
    ipAddress: req.ip,
    userAgent: req.get("user-agent"),
  });

  return toSchoolAdminDTO(updated);
}

async function login({ email, password }, req) {
  const school = req.school;
  if (!school || !schoolAllowed(school)) throw new AppError("School account is unavailable", 403);

  const admin = await SchoolAdmin.findOne({
    schoolId: school._id,
    email: email.toLowerCase(),
  }).select("+passwordHash +tokenVersion");

  if (
    !admin ||
    admin.status !== "active" ||
    !(await comparePassword(password, admin.passwordHash))
  ) {
    throw new AppError("Invalid school ID, email, or password", 401);
  };

  const accessToken = signAccessToken({
    sub: String(admin._id),
    role: "school_admin",
    schoolId: String(school._id),
    tenantSlug: school.schoolSlug,
    ver: admin.tokenVersion || 0,
    tokenType: "access",
    jti: crypto.randomUUID(),
  });

  admin.lastLoginAt = new Date();

  await admin.save();

  await SchoolActivity.create({
    schoolId: school._id,
    actorId: admin._id,
    actorModel: "SchoolAdmin",
    actorRole: "school_admin",
    action: "school_admin.login",
    description: "School administrator signed in",
    metadata: {},
    ipAddress: req.ip,
    userAgent: req.get("user-agent"),
  });
  
  return {
    administrator: toSchoolAdminDTO(admin),
    school: {
      id: String(school._id),
      schoolId: school.schoolId,
      name: school.name,
      abbreviation: school.abbreviation || null,
      schoolSlug: school.schoolSlug,
      portalUrl: require("../../utils/schoolIdentity.js").buildPortalUrl(school.schoolSlug),
    },
    accessToken,
    tokenType: "Bearer",
    expiresIn: env.JWT_EXPIRES_IN,
  };
}


async function setProprietorPassword({ email, password }) {
  const passwordHash = await hashPassword(password);
  const proprietor = await Proprietor.findOneAndUpdate(
    {
      email,
      status: "active",
      emailVerifiedAt: { $ne: null },
      passwordHash: null,
    },
    {
      $set: { passwordHash },
      $inc: { tokenVersion: 1 },
    },
    { new: true, runValidators: true },
  );

  if (!proprietor) {
    throw new AppError(
      "The proprietor email must be verified and the account must not already have a password",
      409,
    );
  }

  return {
    email: proprietor.email,
    passwordSet: true,
  };
}

async function loginProprietor({ email, password }, req) {
  const proprietor = await Proprietor.findOne({ email, status: "active" })
    .select("+passwordHash +tokenVersion");

  if (
    !proprietor ||
    !proprietor.emailVerifiedAt ||
    !proprietor.passwordHash ||
    !(await comparePassword(password, proprietor.passwordHash))
  ) {
    throw new AppError("Invalid proprietor email or password", 401);
  }

  const school = await School.findOne({
    _id: req.school && req.school._id,
    proprietorId: proprietor._id,
  }).select("_id schoolId name schoolSlug registrationStatus registrationSource status proprietorId proprietorOnboarding");

  if (
    !school ||
    school.status !== "active" ||
    school.registrationStatus === "rejected" ||
    (school.registrationSource === "admin_created" && school.proprietorOnboarding && ["pending", "awaiting_verification", "blocked"].includes(school.proprietorOnboarding.status))
  ) {
    throw new AppError("School account is unavailable", 403);
  }

  const accessToken = signAccessToken({
    sub: String(proprietor._id),
    role: "proprietor",
    schoolId: String(school._id),
    tenantSlug: school.schoolSlug,
    ver: proprietor.tokenVersion || 0,
    tokenType: "access",
    jti: crypto.randomUUID(),
  });

  proprietor.lastLoginAt = new Date();
  await proprietor.save();

  await SchoolActivity.create({
    schoolId: school._id,
    actorId: proprietor._id,
    actorModel: "Proprietor",
    actorRole: "proprietor",
    action: "proprietor.login",
    description: "School proprietor signed in",
    metadata: {},
    ipAddress: req.ip,
    userAgent: req.get("user-agent"),
  });

  return {
    proprietor: {
      id: String(proprietor._id),
      fullName: proprietor.fullName,
      email: proprietor.email,
      emailVerified: true,
    },
    school: {
      id: String(school._id),
      schoolId: school.schoolId,
      name: school.name,
      schoolSlug: school.schoolSlug,
      portalUrl: require("../../utils/schoolIdentity.js").buildPortalUrl(school.schoolSlug),
      registrationStatus: school.registrationStatus,
    },
    accessToken,
    tokenType: "Bearer",
    expiresIn: env.JWT_EXPIRES_IN,
  };
}

async function logoutProprietor(proprietorId) {
  const proprietor = await Proprietor.findOneAndUpdate(
    { _id: proprietorId, status: "active" },
    { $inc: { tokenVersion: 1 } },
    { new: true },
  );

  if (!proprietor) {
    throw new AppError("Proprietor account was not found", 404);
  }

  return { loggedOut: true };
}

module.exports = {
  setupAccount,
  login,
  setProprietorPassword,
  loginProprietor,
  logoutProprietor,
};
