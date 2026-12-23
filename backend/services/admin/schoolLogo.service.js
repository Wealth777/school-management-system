const School = require("../../models/School.js");
const AppError = require("../../utils/AppError.js");
const logger = require("../../logger.js");
const { isSupportedImage } = require("../../utils/imageSignature.js");
const {
  uploadSchoolLogo,
  deleteSchoolLogo,
} = require("../storage/cloudinary.service.js");
const { toSchoolDetailsDTO } = require("../../dtos/admin/adminSchool.dto.js");

async function updateSchoolLogo(identifier, file) {
  if (!file) throw new AppError("A school logo file is required", 422);
  if (!isSupportedImage(file.buffer, file.mimetype)) {
    throw new AppError("The uploaded logo content is not a valid JPEG, PNG, or WEBP image", 422);
  }

  const school = await School.findOne(
    /^[a-f\d]{24}$/i.test(identifier) ? { _id: identifier } : { schoolId: identifier },
  );
  if (!school) throw new AppError("School not found", 404);

  const uploaded = await uploadSchoolLogo(file);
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

async function removeSchoolLogo(identifier) {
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

  return toSchoolDetailsDTO(school);
}

module.exports = { updateSchoolLogo, removeSchoolLogo };
