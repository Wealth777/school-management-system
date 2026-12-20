const buildResponse = ({ success, message, data = null, errors = null }) => ({
  success,
  message,
  data: success ? data : null,
  errors: success ? null : errors,
  timestamp: new Date().toISOString(),
});


const sendResponse = (
  res,
  statusCode,
  success,
  message,
  data = null,
  errors = null,
) =>
  res
    .status(statusCode)
    .json(buildResponse({ success, message, data, errors }));


const sendSuccess = (
  res,
  statusCode = 200,
  message = "Operation completed successfully",
  data = null,
) => sendResponse(res, statusCode, true, message, data, null);


const sendError = (
  res,
  statusCode = 500,
  message = "An error occurred",
  errors = null,
) => sendResponse(res, statusCode, false, message, null, errors);


module.exports = { sendResponse, sendSuccess, sendError, buildResponse };
