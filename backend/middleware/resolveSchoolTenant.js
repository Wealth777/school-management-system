const School = require("../models/School.js");
const AppError = require("../utils/AppError.js");
const asyncHandler = require("../utils/asyncHandler.js");
const env = require("../config/env.js");
const { validateSchoolSlug } = require("../utils/schoolIdentity.js");

function hostnameFromHostHeader(value) {
  if (typeof value !== "string" || !value || value.length > 255) {
    throw new AppError("Invalid request hostname", 400);
  }
  const hasInvalidCharacter = [",", "/", "@", String.fromCharCode(92)].some((character) => value.includes(character));
  if (hasInvalidCharacter || /\s/.test(value)) {
    throw new AppError("Invalid request hostname", 400);
  }
  const match = value.match(/^([a-zA-Z0-9.-]+)(?::([0-9]{1,5}))?$/);
  if (!match || (match[2] && Number(match[2]) > 65535)) {
    throw new AppError("Invalid request hostname", 400);
  }
  return match[1].toLowerCase().replace(/\.$/, "");
}

const resolveSchoolTenant = asyncHandler(async (req, res, next) => {
  // Read Host directly. Do not use X-Forwarded-Host as tenant identity.
  const hostname = hostnameFromHostHeader(req.headers.host);
  const baseDomain = env.APP_BASE_DOMAIN.toLowerCase();
  const suffix = "." + baseDomain;

  if (!hostname.endsWith(suffix)) {
    throw new AppError("This hostname does not belong to a school portal", 404);
  }

  const slug = hostname.slice(0, -suffix.length);
  if (!slug || slug.includes(".")) {
    throw new AppError("A valid school subdomain is required", 404);
  }
  validateSchoolSlug(slug);

  const school = await School.findOne({ schoolSlug: slug })
    .select("_id schoolId name abbreviation schoolSlug portalUrl registrationStatus registrationSource status proprietorId proprietor proprietorOnboarding")
    .populate({ path: "proprietorId", select: "emailVerifiedAt" });

  if (!school) throw new AppError("School portal was not found", 404);
  if (school.status !== "active") {
    throw new AppError("This school's account is not active", 403);
  }
  if (school.registrationStatus === "rejected") {
    throw new AppError("This school's registration has been rejected", 403);
  }
  if (
    school.registrationSource === "self_registration" &&
    (!school.proprietorId || !school.proprietorId.emailVerifiedAt)
  ) {
    throw new AppError("Verify the proprietor email before accessing this school", 403);
  }

  req.school = school;
  req.schoolId = String(school._id);
  req.schoolTenant = {
    id: String(school._id),
    schoolId: school.schoolId,
    slug: school.schoolSlug,
    hostname,
  };
  return next();
});

module.exports = resolveSchoolTenant;
module.exports.hostnameFromHostHeader = hostnameFromHostHeader;
