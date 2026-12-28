const School = require("../../../models/School.js");
const AppError = require("../../../utils/AppError.js");
const { normalizeSchoolSlug, buildPortalUrl } = require("../../../utils/schoolIdentity.js");

/**
 * Build a school portal identity before a school record is inserted.
 * The database unique index remains the final authority during concurrent creates.
 */
async function generateSchoolIdentity(abbreviation, options = {}) {
  const schoolSlug = normalizeSchoolSlug(abbreviation);
  const query = { schoolSlug };
  if (options.excludeSchoolId) query._id = { $ne: options.excludeSchoolId };

  if (await School.exists(query)) {
    throw new AppError("This school portal address is unavailable. Choose another abbreviation.", 409);
  }

  return {
    schoolSlug,
    portalUrl: buildPortalUrl(schoolSlug),
  };
}

function isSchoolSlugConflict(error) {
  return Boolean(error && error.code === 11000 &&
    (error.keyPattern?.schoolSlug || error.keyValue?.schoolSlug));
}

module.exports = { generateSchoolIdentity, isSchoolSlugConflict };
