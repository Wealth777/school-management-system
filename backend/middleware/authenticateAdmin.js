const { verifyToken } = require("../utils/token.js");
const Admin = require("../models/Admin.js");
const AppError = require("../utils/AppError.js");
const asyncHandler = require("../utils/asyncHandler.js");

module.exports = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) throw new AppError("Authentication required", 401);
  const token = header.slice(7).trim();
  if (!token) throw new AppError("Authentication required", 401);

  let claims;
  try { claims = verifyToken(token); }
  catch { throw new AppError("Invalid or expired authentication token", 401); }

  if (claims.tokenType !== "access" || claims.role !== "platform_owner" || !claims.sub || !Number.isInteger(claims.ver)) {
    throw new AppError("Invalid Admin access token", 401);
  }

  const admin = await Admin.findById(claims.sub).select("+tokenVersion");
  if (!admin) throw new AppError("Admin account not found", 401);
  if (admin.role !== "platform_owner") throw new AppError("Forbidden", 403);
  if (admin.status !== "active") throw new AppError("Admin account is not active", 403);
  if (admin.tokenVersion !== claims.ver) throw new AppError("Session is no longer valid. Please log in again.", 401);

  req.admin = admin;
  req.auth = { sub: String(admin._id), role: admin.role };
  return next();
});
