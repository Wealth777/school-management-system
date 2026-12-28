const School = require("../models/School.js");
const AppError = require("../utils/AppError.js");
const asyncHandler = require("../utils/asyncHandler.js");

function isSchoolAccessAllowed(school) {
  if (!school || school.registrationStatus === "rejected" || school.status !== "active") {
    return false;
  }

  if (school.registrationSource === "admin_created" && school.proprietorOnboarding && ["pending", "awaiting_verification", "blocked"].includes(school.proprietorOnboarding.status)) return false;

  if (school.registrationSource === "self_registration") {
    const proprietor = school.proprietorId;
    if (!proprietor || !proprietor.emailVerifiedAt) return false;
  }

  return true;
}

const schoolAccess = asyncHandler(async (req, res, next) => {
  const school = req.school;
  if (!school) throw new AppError("Resolved school tenant context is required", 403);

  if (school.registrationStatus === "rejected") {
    throw new AppError(
      "This school's registration has been rejected. Access is restricted.",
      403,
    );
  }

  if (school.status === "suspended") {
    throw new AppError("This school's account is suspended. Contact platform support.", 403);
  }

  if (school.status === "deactivated") {
    throw new AppError("This school's account is deactivated. Contact platform support.", 403);
  }

  if (school.registrationSource === "admin_created" && (!school.proprietorOnboarding || school.proprietorOnboarding.status !== "completed")) {
    throw new AppError("Complete proprietor onboarding before accessing this school.", 403);
  }

  if (
    school.registrationSource === "self_registration" &&
    (!school.proprietorId || !school.proprietorId.emailVerifiedAt)
  ) {
    throw new AppError("Verify the proprietor email before accessing this school.", 403);
  }

  req.schoolId = String(school._id);
  return next();
});

module.exports = schoolAccess;
module.exports.isSchoolAccessAllowed = isSchoolAccessAllowed;
