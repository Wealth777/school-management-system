const crypto = require("node:crypto");
const School = require("../../models/School.js");
const SchoolAdmin = require("../../models/SchoolAdmin.js");
const SchoolActivity = require("../../models/SchoolActivity.js");
const AppError = require("../../utils/AppError.js");
const env = require("../../config/env.js");
const { hashPassword, comparePassword } = require("../../utils/password.js");
const { signAccessToken } = require("../../utils/token.js");

const hashSetupToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const schoolAllowed = (school) => school && school.registrationStatus !== "rejected" && school.status === "active";

async function setupAccount({ setupToken, password }, req) {
  const tokenHash = hashSetupToken(setupToken);
  const admin = await SchoolAdmin.findOne({
    setupTokenHash: tokenHash,
    setupTokenExpiresAt: { $gt: new Date() },
    status: "invited",
  }).select("+setupTokenHash");
  if (!admin) throw new AppError("The setup link is invalid, expired, or already used", 400);
  const passwordHash = await hashPassword(password);
  const updated = await SchoolAdmin.findOneAndUpdate({
    _id: admin._id,
    setupTokenHash: tokenHash,
    setupTokenExpiresAt: { $gt: new Date() },
    status: "invited",
  }, {
    $set: { passwordHash, status: "active" },
    $unset: { setupTokenHash: 1, setupTokenExpiresAt: 1 },
  }, { new: true, runValidators: true });
  if (!updated) throw new AppError("The setup link is invalid, expired, or already used", 400);
  await SchoolActivity.create({
    schoolId: updated.schoolId, actorId: updated._id, actorModel: "SchoolAdmin",
    actorRole: "school_admin", action: "school_admin.setup_completed",
    description: "Initial school administrator completed account setup",
    metadata: {}, ipAddress: req.ip, userAgent: req.get("user-agent"),
  });
  return { id: String(updated._id), fullName: updated.fullName, email: updated.email, status: updated.status };
}

async function login({ schoolId, email, password }, req) {
  const school = await School.findOne({ schoolId: schoolId.trim() }).select("_id schoolId name registrationStatus status");
  if (!school || !schoolAllowed(school)) throw new AppError("School account is unavailable", 403);
  const admin = await SchoolAdmin.findOne({ schoolId: school._id, email: email.toLowerCase() }).select("+passwordHash");
  if (!admin || admin.status !== "active" || !(await comparePassword(password, admin.passwordHash))) {
    throw new AppError("Invalid school ID, email, or password", 401);
  }
  const accessToken = signAccessToken({
    sub: String(admin._id), role: "school_admin", schoolId: String(school._id),
    ver: admin.tokenVersion || 0, tokenType: "access", jti: crypto.randomUUID(),
  });
  admin.lastLoginAt = new Date();
  await admin.save();
  await SchoolActivity.create({
    schoolId: school._id, actorId: admin._id, actorModel: "SchoolAdmin",
    actorRole: "school_admin", action: "school_admin.login",
    description: "School administrator signed in",
    metadata: {}, ipAddress: req.ip, userAgent: req.get("user-agent"),
  });
  return {
    administrator: { id: String(admin._id), fullName: admin.fullName, email: admin.email, role: admin.role, status: admin.status },
    school: { id: String(school._id), schoolId: school.schoolId, name: school.name },
    accessToken, tokenType: "Bearer", expiresIn: env.JWT_EXPIRES_IN,
  };
}

module.exports = { setupAccount, login };
