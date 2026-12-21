const { verifyToken } = require("../utils/token.js");
const SchoolAdmin = require("../models/SchoolAdmin.js");
const AppError = require("../utils/AppError.js");
const asyncHandler = require("../utils/asyncHandler.js");
const schoolAccess = require("./schoolAccess.js");

module.exports = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) throw new AppError("Authentication required", 401);
  let claims;
  try { claims = verifyToken(header.slice(7).trim()); }
  catch { throw new AppError("Invalid or expired authentication token", 401); }
  if (claims.tokenType !== "access" || claims.role !== "school_admin" || !claims.sub || !claims.schoolId || !Number.isInteger(claims.ver)) {
    throw new AppError("Invalid school administrator access token", 401);
  }
  const admin = await SchoolAdmin.findById(claims.sub).select("+tokenVersion");
  if (!admin || admin.status !== "active" || String(admin.schoolId) !== claims.schoolId || (admin.tokenVersion || 0) !== claims.ver) {
    throw new AppError("School administrator session is no longer valid", 401);
  }
  req.schoolAdmin = admin;
  req.schoolId = String(admin.schoolId);
  req.auth = { sub: String(admin._id), role: "school_admin", schoolId: req.schoolId };
  await schoolAccess(req, res, next);
});
