const asyncHandler = require("../../utils/asyncHandler.js");
const { sendSuccess } = require("../../utils/responseStruture.js");
const service = require("../../services/school/proprietorOnboarding.service.js");
exports.status = asyncHandler(async (req, res) => sendSuccess(res, 200, "Proprietor onboarding status retrieved", service.getStatus(req.school)));
exports.submit = asyncHandler(async (req, res) => sendSuccess(res, 200, "Proprietor details submitted", await service.submitDetails(req.school, req.body, req)));
exports.verify = asyncHandler(async (req, res) => sendSuccess(res, 200, "Proprietor email verified", await service.verifyEmail(req.school, req.body, req)));
exports.resend = asyncHandler(async (req, res) => sendSuccess(res, 200, "Verification request processed", await service.resendVerification(req.school, req.body)));
