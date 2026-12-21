const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const env = require("../../config/env.js");
const Admin = require("../../models/Admin.js");
const AppError = require("../../utils/AppError.js");
const { comparePassword } = require("../../utils/password.js");
const {
  signAccessToken,
  signRefreshToken,
  verifyToken,
} = require("../../utils/token.js");
const { isProfileComplete } = require("../../utils/adminProfile.js");
const { toAdminDTO } = require("../../dtos/admin/admin.dto.js");

const refreshHash = (token) => crypto.createHash("sha256").update(token).digest("hex");

const hashMatches = (storedHash, token) => {
  if (typeof storedHash !== "string") return false;

  const actual = Buffer.from(refreshHash(token), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return (
    actual.length === expected.length &&
    crypto.timingSafeEqual(actual, expected)
  );
};

const INVALID_LOGIN = "Invalid email or password";

const dummyPasswordHash = bcrypt.hash(
  "non-account-password-for-timing-only",
  env.BCRYPT_SALT_ROUNDS,
);

function createTokenPair(admin) {
  const claims = {
    sub: String(admin._id),
    role: "platform_owner",
    ver: admin.tokenVersion,
  };
  return {
    accessToken: signAccessToken({
      ...claims,
      tokenType: "access",
      jti: crypto.randomUUID(),
    }),
    refreshToken: signRefreshToken({ ...claims, jti: crypto.randomUUID() }),
  };
}

async function login({ email, password }) {
  const admin = await Admin.findOne({ email }).select(
    "+passwordHash +tokenVersion",
  );

  const passwordMatches = await comparePassword(
    password,
    admin ? admin.passwordHash : await dummyPasswordHash,
  );

  if (!admin || !passwordMatches || admin.role !== "platform_owner")
    throw new AppError(INVALID_LOGIN, 401);
  if (admin.status !== "active")

    throw new AppError("This Admin account is not active", 403);

  const tokens = createTokenPair(admin);

  admin.lastLoginAt = new Date();
  admin.refreshTokenHash = refreshHash(tokens.refreshToken);

  await admin.save();
  return { admin: toAdminDTO(admin), ...tokens, tokenType: "Bearer" };
}

async function refreshSession(refreshToken) {
  if (typeof refreshToken !== "string" || !refreshToken)
    throw new AppError("Refresh token is required", 401);

  let claims;

  try {
    claims = verifyToken(refreshToken);
  } catch {
    throw new AppError("Invalid or expired refresh token", 401);
  };

  if (
    claims.tokenType !== "refresh" ||
    claims.role !== "platform_owner" ||
    !claims.sub ||
    !Number.isInteger(claims.ver)
  ) {
    throw new AppError("Invalid or expired refresh token", 401);
  };

  const admin = await Admin.findById(claims.sub).select(
    "+tokenVersion +refreshTokenHash",
  );

  if (!admin || admin.role !== "platform_owner")
    throw new AppError("Invalid or expired refresh token", 401);

  if (admin.status !== "active")
    throw new AppError("Admin account is not active", 403);

  if (
    admin.tokenVersion !== claims.ver ||
    !hashMatches(admin.refreshTokenHash, refreshToken)
  ) {
    throw new AppError("Invalid or expired refresh token", 401);
  };

  const tokens = createTokenPair(admin);
  const rotatedAdmin = await Admin.findOneAndUpdate(
    {
      _id: admin._id,
      role: "platform_owner",
      status: "active",
      tokenVersion: admin.tokenVersion,
      refreshTokenHash: admin.refreshTokenHash,
    },
    { $set: { refreshTokenHash: refreshHash(tokens.refreshToken) } },
    { new: true, runValidators: true },
  );

  if (!rotatedAdmin)
    throw new AppError("Invalid or expired refresh token", 401);
  return { admin: toAdminDTO(rotatedAdmin), ...tokens, tokenType: "Bearer" };
}

async function logout(adminId) {
  await Admin.findByIdAndUpdate(
    adminId,
    {
      $inc: { tokenVersion: 1 },
      $set: { refreshTokenHash: null },
    },
    { runValidators: true },
  );
}

async function getCurrentAdmin(admin) {
  if (!admin) throw new AppError("Admin account not found", 404);
  return toAdminDTO(admin);
}

async function getProfile(admin) {
  if (!admin) throw new AppError("Admin account not found", 404);
  return toAdminDTO(admin);
}

async function updateProfile(adminId, fields) {
  const current = await Admin.findById(adminId);

  if (!current || current.role !== "platform_owner")
    throw new AppError("Admin account not found", 404);

  Object.assign(current.profile, fields);
  current.profileCompleted = isProfileComplete(current.profile);
  current.profileUpdatedAt = new Date();
  
  await current.save();
  return toAdminDTO(current);
}

module.exports = {
  login,
  refreshSession,
  logout,
  getCurrentAdmin,
  getProfile,
  updateProfile,
};
