const asyncHandler = require("../../utils/asyncHandler.js");
const { sendSuccess } = require("../../utils/responseStruture.js");
const service = require("../../services/school/schoolAuth.service.js");
const AppError = require("../../utils/AppError.js");

exports.setup = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School administrator account setup completed",
    await service.setupAccount(req.body, req),
  ),
);

exports.login = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "School administrator login successful",
    await service.login(req.body, req),
  ),
);

exports.setProprietorPassword = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "Proprietor password created successfully",
    await service.setProprietorPassword(req.body),
  ),
);

exports.proprietorLogin = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "Proprietor login successful",
    await service.loginProprietor(req.body, req),
  ),
);

exports.proprietorLogout = asyncHandler(async (req, res) => {
  if (!req.proprietor) {
    throw new AppError("A proprietor account is required for this operation", 403);
  }

  return sendSuccess(
    res,
    200,
    "Proprietor logged out successfully",
    await service.logoutProprietor(req.proprietor._id),
  );
});
