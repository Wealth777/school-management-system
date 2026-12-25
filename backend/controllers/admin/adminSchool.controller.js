const asyncHandler = require("../../utils/asyncHandler.js");
const { sendSuccess } = require("../../utils/responseStruture.js");
const service = require("../../services/admin/adminSchool.service.js");

exports.create = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    201,
    "School created successfully",
    await service.createSchool(req.body, req.admin, req),
  ),
);

exports.list = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "Schools retrieved successfully",
    await service.listSchools(req.query),
  ),
);

exports.get = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School retrieved successfully",
    await service.getSchool(req.params.schoolId),
  ),
);

exports.statistics = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School statistics retrieved successfully",
    await service.getStatistics(),
  ),
);

exports.approve = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School registration approved",
    await service.changeRegistration(
      req.params.schoolId,
      "approved",
      req.admin,
      null,
      req,
    ),
  ),
);

exports.reject = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School registration rejected",
    await service.changeRegistration(
      req.params.schoolId,
      "rejected",
      req.admin,
      req.body.reason,
      req,
    ),
  ),
);

exports.reconsider = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School registration reconsidered",
    await service.reconsiderSchool(
      req.params.schoolId,
      req.body.registrationStatus,
      req.body.reason,
      req.admin,
      req,
    ),
  ),
);

exports.activate = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School activated",
    await service.changeOperationalStatus(
      req.params.schoolId,
      "active",
      null,
      req.admin,
      req,
    ),
  ),
);

exports.suspend = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School suspended",
    await service.changeOperationalStatus(
      req.params.schoolId,
      "suspended",
      req.body.reason,
      req.admin,
      req,
    ),
  ),
);

exports.deactivate = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School deactivated",
    await service.changeOperationalStatus(
      req.params.schoolId,
      "deactivated",
      req.body.reason,
      req.admin,
      req,
    ),
  ),
);

exports.activities = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School activities retrieved successfully",
    await service.getSchoolActivities(req.params.schoolId, req.query),
  ),
);

exports.platformActivities = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "Platform activities retrieved successfully",
    await service.getActivities(req.query),
  ),
);

const logoService = require("../../services/admin/schoolLogo.service.js");

exports.updateLogo = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School logo updated successfully",
    await logoService.updateSchoolLogo(req.params.schoolId, req.file, req.admin, req),
  ),
);

exports.deleteLogo = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School logo removed successfully",
    await logoService.removeSchoolLogo(req.params.schoolId, req.admin, req),
  ),
);

exports.checkSlugAvailability = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, "School portal address availability checked",
    await service.checkSchoolSlugAvailability(req.params.slug)),
);

exports.updateSlug = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, "School portal address updated successfully",
    await service.updateSchoolSlug(req.params.schoolId, req.body.schoolSlug, req.admin, req)),
);
