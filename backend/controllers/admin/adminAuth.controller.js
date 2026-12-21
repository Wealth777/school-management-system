const asyncHandler = require("../../utils/asyncHandler.js");
const { sendSuccess } = require("../../utils/responseStruture.js");
const { cookieOptions } = require("../../config/cookie.js");
const env = require("../../config/env.js");
const service = require("../../services/admin/adminAuth.service.js");

const refreshCookieOptions = {
  ...cookieOptions,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function setRefreshCookie(res, token) {
  res.cookie("adminRefreshToken", token, refreshCookieOptions);
}

exports.login = asyncHandler(async (req, res) => {
  const result = await service.login(req.body);
  setRefreshCookie(res, result.refreshToken);
  return sendSuccess(res, 200, "Admin login successful", {
    admin: result.admin,
    accessToken: result.accessToken,
    tokenType: result.tokenType,
    expiresIn: env.JWT_EXPIRES_IN,
  });
});

exports.refresh = asyncHandler(async (req, res) => {
  const result = await service.refreshSession(
    req.cookies && req.cookies.adminRefreshToken,
  );
  setRefreshCookie(res, result.refreshToken);
  return sendSuccess(res, 200, "Admin session refreshed successfully", {
    admin: result.admin,
    accessToken: result.accessToken,
    tokenType: result.tokenType,
    expiresIn: env.JWT_EXPIRES_IN,
  });
});

exports.logout = asyncHandler(async (req, res) => {
  await service.logout(req.admin._id);
  res.clearCookie("adminRefreshToken", cookieOptions);
  return sendSuccess(res, 200, "Admin logged out successfully", null);
});

exports.me = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    "Admin account retrieved successfully",
    await service.getCurrentAdmin(req.admin),
  ),
);
