const crypto = require("node:crypto");
const mongoose = require("mongoose");
const School = require("../../models/School.js");
const Proprietor = require("../../models/Proprietor.js");
const ProprietorInvitation = require("../../models/ProprietorInvitation.js");
const ProprietorOnboardingOtp = require("../../models/ProprietorOnboardingOtp.js");
const SchoolActivity = require("../../models/SchoolActivity.js");
const AppError = require("../../utils/AppError.js");
const env = require("../../config/env.js");
const logger = require("../../logger.js");
const { sendVerificationCode, sendProprietorInvitation } = require("../email/email.service.js");

const INVITATION_TTL_MS = 48 * 60 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;
const hash = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
const otpHash = (value) => crypto.createHmac("sha256", env.JWT_SECRET).update(String(value)).digest("hex");
const createOtp = () => String(crypto.randomInt(100000, 1000000));
const createToken = () => crypto.randomBytes(32).toString("base64url");
const sameHash = (a, b) => {
  const left = Buffer.from(a || "", "hex");
  const right = Buffer.from(b || "", "hex");
  return left.length === right.length && left.length > 0 && crypto.timingSafeEqual(left, right);
};
const schoolQuery = (id) => mongoose.isValidObjectId(id) ? { _id: id } : { schoolId: id };

async function audit(schoolId, action, description, metadata = {}, req = {}, actor = null, actorRole = "system") {
  await SchoolActivity.create({
    schoolId, actorId: actor && actor._id || null,
    actorModel: actor ? (actorRole === "platform_owner" ? "Admin" : "Proprietor") : "Admin",
    actorRole, action, description, metadata,
    ipAddress: req && req.ip,
    userAgent: req && req.get ? req.get("user-agent") : undefined,
  });
}

async function createInvitation(school, admin, req, session) {
  const email = String(school.proprietor && school.proprietor.email || "").trim().toLowerCase();
  if (!email) throw new AppError("A proprietor email is required for onboarding", 422);
  const token = createToken();
  const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);
  await ProprietorInvitation.updateMany(
    { schoolId: school._id, usedAt: null, invalidatedAt: null },
    { $set: { invalidatedAt: new Date() } }, { session },
  );
  await ProprietorInvitation.create([{
    schoolId: school._id, email, tokenHash: hash(token), expiresAt,
    createdBy: admin && admin._id || null,
  }], { session });
  await SchoolActivity.create([{
    schoolId: school._id, actorId: admin && admin._id || null,
    actorModel: "Admin", actorRole: "platform_owner",
    action: "proprietor.invited", description: "Proprietor onboarding invitation generated",
    metadata: { email, expiresAt: expiresAt.toISOString() },
    ipAddress: req && req.ip, userAgent: req && req.get ? req.get("user-agent") : undefined,
  }], { session });
  return { token, email, expiresAt };
}

async function deliverInvitation(school, invitation) {
  try {
    const portal = String(school.portalUrl || "").replace(/\/$/, "");
    const setupUrl = portal + "/onboarding/proprietor?token=" + encodeURIComponent(invitation.token);
    await sendProprietorInvitation({ email: invitation.email, schoolName: school.name, setupUrl, expiresAt: invitation.expiresAt });
    return "sent";
  } catch (error) {
    logger.warn("Proprietor invitation delivery failed", { schoolId: String(school._id), message: error.message });
    return "pending";
  }
}

async function issueOtp(school, proprietor) {
  const code = createOtp();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);
  await ProprietorOnboardingOtp.findOneAndUpdate(
    { schoolId: school._id, email: proprietor.email },
    { $set: {
      schoolId: school._id, proprietorId: proprietor._id, email: proprietor.email,
      codeHash: otpHash(code), expiresAt, attempts: 0, consumedAt: null, lastSentAt: now,
    } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  );
  return { code, expiresAt };
}

async function deliverOtp(school, proprietor, code) {
  try {
    await sendVerificationCode({ email: proprietor.email, fullName: proprietor.fullName, code });
    return "sent";
  } catch (error) {
    logger.warn("Proprietor onboarding OTP delivery failed", { schoolId: String(school._id), message: error.message });
    return "pending";
  }
}

async function submitDetails(school, input, req) {
  if (!school || school.registrationSource !== "admin_created") throw new AppError("This school does not use proprietor invitation onboarding", 404);
  if (school.proprietorOnboarding && school.proprietorOnboarding.status === "blocked") throw new AppError("Proprietor onboarding is blocked", 403);
  if (school.proprietorOnboarding && school.proprietorOnboarding.status === "completed") throw new AppError("Proprietor onboarding has already been completed", 409);
  const email = String(input.email || "").trim().toLowerCase();
  const now = new Date();
  const invitation = await ProprietorInvitation.findOne({
    schoolId: school._id, email, tokenHash: hash(input.token), usedAt: null,
    invalidatedAt: null, expiresAt: { $gt: now },
  }).select("+tokenHash");
  if (!invitation) throw new AppError("The onboarding invitation is invalid, expired, or already used", 403);

  const session = await mongoose.startSession();
  let proprietor;
  let alreadyVerified = false;
  try {
    await session.withTransaction(async () => {
      const consumed = await ProprietorInvitation.findOneAndUpdate(
        { _id: invitation._id, usedAt: null, invalidatedAt: null, expiresAt: { $gt: now } },
        { $set: { usedAt: now } }, { new: true, session },
      );
      if (!consumed) throw new AppError("The onboarding invitation has already been used", 409);

      proprietor = await Proprietor.findOne({ email }).session(session);
      if (proprietor && proprietor.status !== "active") throw new AppError("This proprietor account is unavailable", 403);
      if (!proprietor) {
        proprietor = (await Proprietor.create([{
          fullName: input.fullName.trim(), email, phoneNumber: input.phoneNumber || null,
        }], { session }))[0];
      } else {
        proprietor.fullName = input.fullName.trim();
        if (input.phoneNumber) proprietor.phoneNumber = input.phoneNumber;
        await proprietor.save({ session });
      }
      alreadyVerified = Boolean(proprietor.emailVerifiedAt);
      const contact = school.proprietor && typeof school.proprietor.toObject === "function"
        ? school.proprietor.toObject() : { ...(school.proprietor || {}) };
      contact.fullName = proprietor.fullName;
      contact.email = email;
      contact.phoneNumber = proprietor.phoneNumber || null;
      await School.updateOne({ _id: school._id, registrationSource: "admin_created" }, {
        $set: {
          proprietorId: proprietor._id, proprietor: contact,
          "proprietorOnboarding.status": alreadyVerified ? "completed" : "awaiting_verification",
          "proprietorOnboarding.startedAt": now,
          "proprietorOnboarding.completedAt": alreadyVerified ? now : null,
        },
      }, { session });
      await SchoolActivity.create([{
        schoolId: school._id, actorId: proprietor._id, actorModel: "Proprietor",
        actorRole: "proprietor", action: "proprietor.details_submitted",
        description: "Proprietor submitted onboarding details",
        metadata: { email, emailVerified: alreadyVerified },
        ipAddress: req.ip, userAgent: req.get("user-agent"),
      }], { session });
    });
  } finally { await session.endSession(); }

  if (alreadyVerified) return { status: "completed", email, emailVerified: true, verification: { required: false } };
  const verification = await issueOtp(school, proprietor);
  const deliveryStatus = await deliverOtp(school, proprietor, verification.code);
  return {
    status: "awaiting_verification", email, emailVerified: false,
    verification: { required: true, deliveryStatus, expiresAt: verification.expiresAt.toISOString() },
  };
}

async function verifyEmail(school, input, req) {
  if (!school || school.registrationSource !== "admin_created") throw new AppError("This school does not use proprietor invitation onboarding", 404);
  if (school.proprietorOnboarding && school.proprietorOnboarding.status === "blocked") throw new AppError("Proprietor onboarding is blocked", 403);
  const email = String(input.email || "").trim().toLowerCase();
  const record = await ProprietorOnboardingOtp.findOne({ schoolId: school._id, email }).select("+codeHash");
  const now = new Date();
  if (!record || record.consumedAt || record.expiresAt <= now || record.attempts >= MAX_ATTEMPTS) {
    throw new AppError("The verification code is invalid or expired", 400);
  }
  if (!sameHash(otpHash(input.otp), record.codeHash)) {
    await ProprietorOnboardingOtp.updateOne(
      { _id: record._id, consumedAt: null, expiresAt: { $gt: now }, attempts: { $lt: MAX_ATTEMPTS } },
      { $inc: { attempts: 1 } },
    );
    throw new AppError("The verification code is invalid or expired", 400);
  }
  const session = await mongoose.startSession();
  let proprietor;
  try {
    await session.withTransaction(async () => {
      const consumed = await ProprietorOnboardingOtp.findOneAndUpdate(
        { _id: record._id, codeHash: record.codeHash, consumedAt: null, expiresAt: { $gt: now }, attempts: { $lt: MAX_ATTEMPTS } },
        { $set: { consumedAt: now } }, { new: true, session },
      );
      if (!consumed) throw new AppError("The verification code is invalid, expired, or already used", 400);
      proprietor = await Proprietor.findOneAndUpdate(
        { _id: consumed.proprietorId, email, status: "active" },
        { $set: { emailVerifiedAt: now } }, { new: true, session },
      );
      if (!proprietor) throw new AppError("The proprietor account is unavailable", 404);
      const updated = await School.findOneAndUpdate(
        { _id: school._id, proprietorId: proprietor._id, "proprietorOnboarding.status": "awaiting_verification" },
        { $set: { "proprietorOnboarding.status": "completed", "proprietorOnboarding.completedAt": now } },
        { new: true, session },
      );
      if (!updated) throw new AppError("Proprietor onboarding state changed. Request a new verification code.", 409);
      await SchoolActivity.create([{
        schoolId: school._id, actorId: proprietor._id, actorModel: "Proprietor",
        actorRole: "proprietor", action: "proprietor.onboarding_completed",
        description: "Proprietor email verified and onboarding completed",
        metadata: { email }, ipAddress: req.ip, userAgent: req.get("user-agent"),
      }], { session });
    });
  } finally { await session.endSession(); }
  return { email, emailVerified: true, status: "completed", verifiedAt: now.toISOString() };
}

async function resendVerification(school, input) {
  if (!school || school.registrationSource !== "admin_created") throw new AppError("This school does not use proprietor invitation onboarding", 404);
  if (!school.proprietorId || !school.proprietorOnboarding || school.proprietorOnboarding.status !== "awaiting_verification") {
    throw new AppError("Proprietor onboarding is not awaiting verification", 409);
  }
  const email = String(input.email || "").trim().toLowerCase();
  if (email !== school.proprietorOnboarding.invitedEmail) throw new AppError("The email does not match the invited proprietor", 403);
  const existing = await ProprietorOnboardingOtp.findOne({ schoolId: school._id, email });
  if (existing && Date.now() - existing.lastSentAt.getTime() < RESEND_COOLDOWN_MS) throw new AppError("Please wait before requesting another verification code", 429);
  const proprietor = await Proprietor.findById(school.proprietorId._id || school.proprietorId);
  if (!proprietor || proprietor.emailVerifiedAt) throw new AppError("Proprietor verification is no longer required", 409);
  const verification = await issueOtp(school, proprietor);
  const deliveryStatus = await deliverOtp(school, proprietor, verification.code);
  return { message: "Verification request processed", deliveryStatus, expiresAt: verification.expiresAt.toISOString() };
}

function getStatus(school, includePrivateDetails = false) {
  if (!school) throw new AppError("School tenant context is required", 404);
  const onboarding = school.proprietorOnboarding || {};
  return {
    schoolId: String(school._id), schoolSlug: school.schoolSlug, portalUrl: school.portalUrl,
    registrationSource: school.registrationSource, status: onboarding.status || "not_required",
    ...(includePrivateDetails ? { invitedEmail: onboarding.invitedEmail || school.proprietor && school.proprietor.email || null } : {}),
    startedAt: onboarding.startedAt || null, completedAt: onboarding.completedAt || null,
  };
}

async function adminStatus(id) {
  const school = await School.findOne(schoolQuery(id));
  if (!school) throw new AppError("School not found", 404);
  return getStatus(school, true);
}

async function regenerateInvitation(id, admin, req) {
  const school = await School.findOne(schoolQuery(id));
  if (!school || school.registrationSource !== "admin_created") throw new AppError("Admin-created school not found", 404);
  if (["blocked", "completed"].includes(school.proprietorOnboarding.status)) throw new AppError("Invitation cannot be regenerated for this onboarding state", 409);
  const session = await mongoose.startSession();
  let invitation;
  try { await session.withTransaction(async () => { invitation = await createInvitation(school, admin, req, session); }); }
  finally { await session.endSession(); }
  return { status: "pending", deliveryStatus: await deliverInvitation(school, invitation), expiresAt: invitation.expiresAt.toISOString() };
}

async function invalidateInvitation(id, admin, req) {
  const school = await School.findOne(schoolQuery(id));
  if (!school || school.registrationSource !== "admin_created") throw new AppError("Admin-created school not found", 404);
  await ProprietorInvitation.updateMany({ schoolId: school._id, usedAt: null, invalidatedAt: null }, { $set: { invalidatedAt: new Date() } });
  await audit(school._id, "proprietor.invitation_invalidated", "Proprietor onboarding invitation invalidated", {}, req, admin, "platform_owner");
  return { invalidated: true };
}

async function setBlocked(id, blocked, reason, admin, req) {
  const school = await School.findOne(schoolQuery(id));
  if (!school || school.registrationSource !== "admin_created") throw new AppError("Admin-created school not found", 404);
  if (school.proprietorOnboarding.status === "completed" && blocked) throw new AppError("Completed onboarding cannot be blocked", 409);
  school.proprietorOnboarding.status = blocked ? "blocked" : "pending";
  school.proprietorOnboarding.blockedAt = blocked ? new Date() : null;
  school.proprietorOnboarding.blockedReason = blocked ? reason : null;
  await school.save();
  if (blocked) await ProprietorInvitation.updateMany({ schoolId: school._id, usedAt: null, invalidatedAt: null }, { $set: { invalidatedAt: new Date() } });
  await audit(school._id, blocked ? "proprietor.onboarding_blocked" : "proprietor.onboarding_unblocked",
    blocked ? "Proprietor onboarding blocked" : "Proprietor onboarding unblocked", { reason: reason || null }, req, admin, "platform_owner");
  return getStatus(school);
}

module.exports = { createInvitation, deliverInvitation, submitDetails, verifyEmail, resendVerification, getStatus, adminStatus, regenerateInvitation, invalidateInvitation, setBlocked };
