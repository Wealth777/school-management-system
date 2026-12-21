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
