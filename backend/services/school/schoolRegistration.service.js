const crypto = require("node:crypto");
const mongoose = require("mongoose");
const School = require("../../models/School.js");
const Proprietor = require("../../models/Proprietor.js");
const EmailVerification = require("../../models/EmailVerification.js");
const SchoolActivity = require("../../models/SchoolActivity.js");
const AppError = require("../../utils/AppError.js");
const env = require("../../config/env.js");
const logger = require("../../logger.js");
const { isSupportedImage } = require("../../utils/imageSignature.js");
const { uploadSchoolLogo } = require("../storage/cloudinary.service.js");
const { sendVerificationCode } = require("../email/email.service.js");
const { normalizeSchoolSlug, buildPortalUrl } = require("../../utils/schoolIdentity.js");

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function hashOtp(code) {
  return crypto
    .createHmac("sha256", env.JWT_SECRET)
    .update(String(code))
    .digest("hex");
}

function createOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

async function saveVerificationCode(proprietor) {
  const code = createOtp();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  await EmailVerification.findOneAndUpdate(
    { email: proprietor.email },
    {
      $set: {
        proprietorId: proprietor._id,
        email: proprietor.email,
        codeHash: hashOtp(code),
        expiresAt,
        attempts: 0,
        consumedAt: null,
        lastSentAt: now,
      },
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  );

  return { code, expiresAt };
}

async function deliverVerification(proprietor, code) {
  try {
    await sendVerificationCode({
      email: proprietor.email,
      fullName: proprietor.fullName,
      code,
    });
    return "sent";
  } catch (error) {
    logger.warn("Proprietor verification email delivery failed", {
      email: proprietor.email,
      message: error.message,
    });
    return "pending";
  }
}

async function registerSchool(input, file, req) {
  const schoolSlug = normalizeSchoolSlug(input.abbreviation);
  if (await School.exists({ schoolSlug })) {
    throw new AppError("This school portal address is unavailable. Choose another abbreviation.", 409);
  }
  let logo = null;

  if (file) {
    if (!isSupportedImage(file.buffer, file.mimetype)) {
      throw new AppError("The uploaded logo content is not a valid JPEG, PNG, or WEBP image", 422);
    }
    try {
      logo = await uploadSchoolLogo(file);
    } catch (error) {
      logger.error("School logo upload failed", { message: error.message });
      throw new AppError("School logo upload failed. Please try again.", 502);
    }
  }

  const session = await mongoose.startSession();
  let school;
  let proprietor;
  let verification = null;

  try {
    await session.withTransaction(async () => {
      proprietor = await Proprietor.findOne({ email: input.proprietor.email }).session(session);

      if (proprietor && proprietor.status !== "active") {
        throw new AppError("This proprietor account is unavailable", 403);
      }

      if (!proprietor) {
        proprietor = (
          await Proprietor.create(
            [{
              fullName: input.proprietor.fullName,
              email: input.proprietor.email,
              phoneNumber: input.proprietor.phoneNumber,
            }],
            { session },
          )
        )[0];
      }

      school = (
        await School.create(
          [{
            schoolId: "SCH-" + crypto.randomBytes(6).toString("hex").toUpperCase(),
            name: input.name,
            abbreviation: input.abbreviation,
            schoolSlug,
            schoolType: input.schoolType,
            email: input.email,
            phoneNumber: input.phoneNumber,
            alternativePhoneNumber: input.alternativePhoneNumber,
            website: input.website,
            logoUrl: logo ? logo.logoUrl : null,
            logoPublicId: logo ? logo.logoPublicId : null,
            location: input.location,
            proprietorId: proprietor._id,
            proprietor: input.proprietor,
            configuration: input.configuration,
            registrationSource: "self_registration",
            registrationStatus: "pending",
            status: "active",
          }],
          { session },
        )
      )[0];

      await SchoolActivity.create(
        [{
          schoolId: school._id,
          actorId: proprietor._id,
          actorModel: "Proprietor",
          actorRole: "proprietor",
          action: "school.self_registered",
          description: "School registration submitted by its proprietor",
          metadata: {
            schoolId: school.schoolId,
            registrationStatus: school.registrationStatus,
            hasLogo: Boolean(logo),
          },
          ipAddress: req.ip,
          userAgent: req.get("user-agent"),
        }],
        { session },
      );

      if (!proprietor.emailVerifiedAt) {
        verification = await EmailVerification.findOne({ email: proprietor.email }).session(session);
        if (
          verification &&
          verification.lastSentAt &&
          Date.now() - verification.lastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
        ) {
          return;
        }

        const code = createOtp();
        const now = new Date();
        const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

        await EmailVerification.findOneAndUpdate(
          { email: proprietor.email },
          {
            $set: {
              proprietorId: proprietor._id,
              email: proprietor.email,
              codeHash: hashOtp(code),
              expiresAt,
              attempts: 0,
              consumedAt: null,
              lastSentAt: now,
            },
          },
          {
            upsert: true,
            new: true,
            runValidators: true,
            setDefaultsOnInsert: true,
            session,
          },
        );

        verification = { code, expiresAt };
      }
    });
  } catch (error) {
    if (error && error.code === 11000 && (error.keyPattern?.schoolSlug || error.keyValue?.schoolSlug)) {
      error = new AppError("This school portal address is unavailable. Choose another abbreviation.", 409);
    }
    if (logo) {
      try {
        const { deleteSchoolLogo } = require("../storage/cloudinary.service.js");
        await deleteSchoolLogo(logo.logoPublicId);
      } catch (cleanupError) {
        logger.error("Cloudinary compensation failed after registration error", {
          message: cleanupError.message,
        });
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }

  let deliveryStatus = proprietor.emailVerifiedAt ? "already_verified" : "pending";
  if (verification && verification.code) {
    deliveryStatus = await deliverVerification(proprietor, verification.code);
  }

  return {
    school: {
      id: String(school._id),
      schoolId: school.schoolId,
      name: school.name,
      abbreviation: school.abbreviation,
      schoolSlug: school.schoolSlug,
      portalUrl: buildPortalUrl(school.schoolSlug),
      email: school.email || null,
      phoneNumber: school.phoneNumber,
      logoUrl: school.logoUrl || null,
      registrationStatus: school.registrationStatus,
      status: school.status,
    },
    proprietor: {
      id: String(proprietor._id),
      fullName: proprietor.fullName,
      email: proprietor.email,
      emailVerified: Boolean(proprietor.emailVerifiedAt),
    },
    verification: {
      required: !proprietor.emailVerifiedAt,
      deliveryStatus,
      expiresAt: verification && verification.expiresAt
        ? verification.expiresAt.toISOString()
        : null,
    },
  };
}

async function verifyEmail({ email, otp }) {
  const record = await EmailVerification.findOne({ email })
    .select("+codeHash");

  const now = new Date();
  if (
    !record ||
    record.consumedAt ||
    record.expiresAt <= now ||
    record.attempts >= OTP_MAX_ATTEMPTS
  ) {
    throw new AppError("The verification code is invalid or expired", 400);
  }

  const suppliedHash = Buffer.from(hashOtp(otp), "hex");
  const storedHash = Buffer.from(record.codeHash, "hex");
  const matches =
    suppliedHash.length === storedHash.length &&
    crypto.timingSafeEqual(suppliedHash, storedHash);

  if (!matches) {
    await EmailVerification.updateOne(
      {
        _id: record._id,
        consumedAt: null,
        expiresAt: { $gt: now },
        attempts: { $lt: OTP_MAX_ATTEMPTS },
      },
      { $inc: { attempts: 1 } },
    );
    throw new AppError("The verification code is invalid or expired", 400);
  }

  const consumed = await EmailVerification.findOneAndUpdate(
    {
      _id: record._id,
      codeHash: record.codeHash,
      consumedAt: null,
      expiresAt: { $gt: now },
      attempts: { $lt: OTP_MAX_ATTEMPTS },
    },
    { $set: { consumedAt: now } },
    { new: true },
  );

  if (!consumed) {
    throw new AppError("The verification code is invalid, expired, or already used", 400);
  }

  const proprietor = await Proprietor.findOneAndUpdate(
    { _id: consumed.proprietorId, email: consumed.email, status: "active" },
    { $set: { emailVerifiedAt: now } },
    { new: true },
  );

  if (!proprietor) {
    throw new AppError("The proprietor account is unavailable", 404);
  }

  await SchoolActivity.create({
    schoolId: null,
    actorId: proprietor._id,
    actorModel: "Proprietor",
    actorRole: "proprietor",
    action: "proprietor.email_verified",
    description: "Proprietor email address verified",
    metadata: {},
  });

  return {
    email: proprietor.email,
    emailVerified: true,
    verifiedAt: now.toISOString(),
  };
}

async function resendVerification({ email }) {
  const genericResponse = {
    message: "If the proprietor account requires verification, a new code will be sent.",
  };

  const proprietor = await Proprietor.findOne({ email, status: "active" });
  if (!proprietor || proprietor.emailVerifiedAt) return genericResponse;

  const existing = await EmailVerification.findOne({ email });
  if (
    existing &&
    existing.lastSentAt &&
    Date.now() - existing.lastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
  ) {
    throw new AppError("Please wait before requesting another verification code", 429);
  }

  const verification = await saveVerificationCode(proprietor);
  await deliverVerification(proprietor, verification.code);
  return genericResponse;
}

module.exports = { registerSchool, verifyEmail, resendVerification };
