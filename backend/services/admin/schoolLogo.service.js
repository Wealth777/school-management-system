const School = require("../../models/School.js");
const SchoolActivity = require("../../models/SchoolActivity.js");
const AppError = require("../../utils/AppError.js");
const logger = require("../../logger.js");
const { isSupportedImage } = require("../../utils/imageSignature.js");
const {
  uploadSchoolLogo,
  deleteSchoolLogo,
} = require("../storage/cloudinary.service.js");
const { toSchoolDetailsDTO } = require("../../dtos/admin/adminSchool.dto.js");


async function writeLogoActivity(school, admin, req, action, description) {
  try {
    await SchoolActivity.create({
      schoolId: school._id,
      actorId: admin && admin._id,
      actorModel: "Admin",
      actorRole: "platform_owner",
      action,
      description,
      metadata: { schoolId: school.schoolId },
      ipAddress: req && req.ip,
      userAgent: req && req.get ? req.get("user-agent") : undefined,
    });
  } catch (error) {
    logger.error("School logo audit event failed", {
      schoolId: school.schoolId,
      action,
      message: error.message,
    });
  }
}

async function updateSchoolLogo(identifier, file, admin, req) {
  if (!file) throw new AppError("A school logo file is required", 422);
  if (!isSupportedImage(file.buffer, file.mimetype)) {
    throw new AppError("The uploaded logo content is not a valid JPEG, PNG, or WEBP image", 422);
  }

  const school = await School.findOne(
    /^[a-f\d]{24}$/i.test(identifier) ? { _id: identifier } : { schoolId: identifier },
  );
  if (!school) throw new AppError("School not found", 404);

  let uploaded;
  try {
    uploaded = await uploadSchoolLogo(file);
  } catch (error) {
    logger.error("Cloudinary school logo upload failed", {
      schoolId: school.schoolId,
      message: error.message,
    });
    throw new AppError("School logo upload failed. Please try again.", 502);
  }
  const previousPublicId = school.logoPublicId;

  try {
    school.logoUrl = uploaded.logoUrl;
    school.logoPublicId = uploaded.logoPublicId;
    await school.save();
  } catch (error) {
    try {
      await deleteSchoolLogo(uploaded.logoPublicId);
    } catch (cleanupError) {
      logger.error("New Cloudinary logo cleanup failed", {
        schoolId: school.schoolId,
        message: cleanupError.message,
      });
    }
    throw error;
  }

  await writeLogoActivity(
    school,
    admin,
    req,
    "school.logo_updated",
    "School logo was updated by the platform owner",
  );

  if (previousPublicId && previousPublicId !== uploaded.logoPublicId) {
    try {
      await deleteSchoolLogo(previousPublicId);
    } catch (error) {
      logger.warn("Previous Cloudinary logo cleanup failed", {
        schoolId: school.schoolId,
        message: error.message,
      });
    }
  }

  return toSchoolDetailsDTO(school);
}

async function removeSchoolLogo(identifier, admin, req) {
  const school = await School.findOne(
    /^[a-f\d]{24}$/i.test(identifier) ? { _id: identifier } : { schoolId: identifier },
  );
  if (!school) throw new AppError("School not found", 404);

  const previous = {
    logoUrl: school.logoUrl,
    logoPublicId: school.logoPublicId,
  };

  if (!previous.logoPublicId) {
    school.logoUrl = null;
    await school.save();
    return toSchoolDetailsDTO(school);
  }

  school.logoUrl = null;
  school.logoPublicId = null;
  await school.save();

  try {
    await deleteSchoolLogo(previous.logoPublicId);
  } catch (error) {
    try {
      school.logoUrl = previous.logoUrl;
      school.logoPublicId = previous.logoPublicId;
      await school.save();
    } catch (restoreError) {
      logger.error("School logo database compensation failed", {
        schoolId: school.schoolId,
        message: restoreError.message,
      });
    }
    throw new AppError("Logo removal failed. The previous logo reference was restored when possible.", 502);
  }

  await writeLogoActivity(
    school,
    admin,
    req,
    "school.logo_removed",
    "School logo was removed by the platform owner",
  );

  return toSchoolDetailsDTO(school);
}

module.exports = { updateSchoolLogo, removeSchoolLogo };
