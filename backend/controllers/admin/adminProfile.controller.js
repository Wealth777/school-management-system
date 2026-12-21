const asyncHandler = require("../../utils/asyncHandler.js");
const { sendSuccess } = require("../../utils/responseStruture.js");
const service = require("../../services/admin/adminAuth.service.js");

exports.getProfile = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "Admin profile retrieved successfully",
    await service.getProfile(req.admin),
  ),
);

exports.updateProfile = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "Admin profile updated successfully",
    await service.updateProfile(req.admin._id, req.body),
  ),
);
