const asyncHandler = require("../../utils/asyncHandler.js");
const { sendSuccess } = require("../../utils/responseStruture.js");
const service = require("../../services/school/schoolRegistration.service.js");

exports.register = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    201,
    "School registration submitted successfully",
    await service.registerSchool(req.body, req.file, req),
  ),
);

exports.verifyEmail = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "Proprietor email verified successfully",
    await service.verifyEmail(req.body),
  ),
);

exports.resendVerification = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "Verification request processed",
    await service.resendVerification(req.body),
  ),
);
