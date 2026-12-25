const { verifyToken } = require("../utils/token.js");
const SchoolAdmin = require("../models/SchoolAdmin.js");
const Proprietor = require("../models/Proprietor.js");
const School = require("../models/School.js");
const AppError = require("../utils/AppError.js");
const asyncHandler = require("../utils/asyncHandler.js");
const schoolAccess = require("./schoolAccess.js");

module.exports = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new AppError("Authentication required", 401);
  }

  let claims;
  try {
    claims = verifyToken(header.slice(7).trim());
  } catch {
    throw new AppError("Invalid or expired authentication token", 401);
  }

  if (!req.school) throw new AppError("School tenant context is required", 403);

  if (
    claims.tokenType !== "access" ||
    !claims.sub ||
    !claims.schoolId ||
    claims.schoolId !== String(req.school._id) ||
    !Number.isInteger(claims.ver)
  ) {
    throw new AppError("Invalid school access token", 401);
  }

  if (claims.role === "proprietor") {
    const proprietor = await Proprietor.findById(claims.sub).select("+tokenVersion");

    if (
      !proprietor ||
      proprietor.status !== "active" ||
      !proprietor.emailVerifiedAt ||
      (proprietor.tokenVersion || 0) !== claims.ver
    ) {
      throw new AppError("Proprietor session is no longer valid", 401);
    }

    const school = await School.findOne({
      _id: req.school._id,
      proprietorId: proprietor._id,
    }).select("_id");

    if (!school) {
      throw new AppError("This proprietor does not have access to the selected school", 403);
    }

    req.proprietor = proprietor;
    req.schoolId = String(school._id);
    req.auth = {
      sub: String(proprietor._id),
      role: "proprietor",
      schoolId: req.schoolId,
    };
    await schoolAccess(req, res, next);
    return;
  }

  if (claims.role !== "school_admin") {
    throw new AppError("Invalid school access token", 401);
  }

  const admin = await SchoolAdmin.findById(claims.sub).select("+tokenVersion");
  if (
    !admin ||
    admin.status !== "active" ||
    String(admin.schoolId) !== String(req.school._id) ||
    (admin.tokenVersion || 0) !== claims.ver
  ) {
    throw new AppError("School administrator session is no longer valid", 401);
  }

  req.schoolAdmin = admin;
  req.schoolId = String(req.school._id);
  req.auth = {
    sub: String(admin._id),
    role: "school_admin",
    schoolId: req.schoolId,
  };
  await schoolAccess(req, res, next);
});
