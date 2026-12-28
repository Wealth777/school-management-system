const asyncHandler = require("../../utils/asyncHandler.js");
const { sendSuccess } = require("../../utils/responseStruture.js");
const service = require("../../services/admin/adminSchool.service.js");
exports.status = asyncHandler(async (req, res) => sendSuccess(res, 200, "Proprietor onboarding status retrieved", await service.getProprietorOnboardingStatus(req.params.schoolId)));
exports.regenerate = asyncHandler(async (req, res) => sendSuccess(res, 200, "Proprietor invitation regenerated", await service.regenerateProprietorInvitation(req.params.schoolId, req.admin, req)));
exports.invalidate = asyncHandler(async (req, res) => sendSuccess(res, 200, "Proprietor invitation invalidated", await service.invalidateProprietorInvitation(req.params.schoolId, req.admin, req)));
exports.block = asyncHandler(async (req, res) => sendSuccess(res, 200, "Proprietor onboarding blocked", await service.setProprietorOnboardingBlocked(req.params.schoolId, true, req.body.reason, req.admin, req)));
exports.unblock = asyncHandler(async (req, res) => sendSuccess(res, 200, "Proprietor onboarding unblocked", await service.setProprietorOnboardingBlocked(req.params.schoolId, false, null, req.admin, req)));
