const asyncHandler = require("../../utils/asyncHandler.js");
const { sendSuccess } = require("../../utils/responseStruture.js");
const service = require("../../services/school/schoolAuth.service.js");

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
