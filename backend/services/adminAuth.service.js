const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const env = require("../config/env.js");
const Admin = require("../models/Admin.js");
const AppError = require("../utils/AppError.js");
const { comparePassword } = require("../utils/password.js");
const { signAccessToken, signRefreshToken } = require("../utils/token.js");
const { isProfileComplete, serializeAdmin } = require("../utils/adminProfile.js");

const refreshHash = (token) => crypto.createHash("sha256").update(token).digest("hex");
const INVALID_LOGIN = "Invalid email or password";
const dummyPasswordHash = bcrypt.hash("non-account-password-for-timing-only", env.BCRYPT_SALT_ROUNDS);

async function login({ email, password }) {
  const admin = await Admin.findOne({ email }).select("+passwordHash +tokenVersion");
  const passwordMatches = await comparePassword(password, admin ? admin.passwordHash : await dummyPasswordHash);
  if (!admin || !passwordMatches || admin.role !== "platform_owner") throw new AppError(INVALID_LOGIN, 401);
  if (admin.status !== "active") throw new AppError("This Admin account is not active", 403);

  const claims = { sub: String(admin._id), role: "platform_owner", ver: admin.tokenVersion };
  const accessToken = signAccessToken({ ...claims, tokenType: "access", jti: crypto.randomUUID() });
  const refreshToken = signRefreshToken({ ...claims, jti: crypto.randomUUID() });

  admin.lastLoginAt = new Date();
  admin.refreshTokenHash = refreshHash(refreshToken);
  await admin.save();

  return { admin: serializeAdmin(admin), accessToken, refreshToken, tokenType: "Bearer" };
}

async function logout(adminId) {
  await Admin.findByIdAndUpdate(adminId, {
    $inc: { tokenVersion: 1 },
    $set: { refreshTokenHash: null },
  }, { runValidators: true });
}

async function getCurrentAdmin(admin) {
  if (!admin) throw new AppError("Admin account not found", 404);
  return serializeAdmin(admin);
}

async function getProfile(admin) {
  if (!admin) throw new AppError("Admin account not found", 404);
  return serializeAdmin(admin);
}

async function updateProfile(adminId, fields) {
  const current = await Admin.findById(adminId);
  if (!current || current.role !== "platform_owner") throw new AppError("Admin account not found", 404);
  Object.assign(current.profile, fields);
  current.profileCompleted = isProfileComplete(current.profile);
  current.profileUpdatedAt = new Date();
  await current.save();
  return serializeAdmin(current);
}

module.exports = { login, logout, getCurrentAdmin, getProfile, updateProfile };
