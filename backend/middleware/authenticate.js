const { verifyToken } = require("../utils/token.js");
const AppError = require("../utils/AppError.js");

module.exports = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer "))
    return next(new AppError("Authentication required", 401));

  const token = header.slice(7).trim();

  if (!token) return next(new AppError("Authentication token is missing", 401));

  try {
    const payload = verifyToken(token);

    if (payload.tokenType === "refresh")
      return next(new AppError("Access token required", 401));

    req.auth = payload;

    req.user = payload;
    
    return next();
  } catch (err) {
    return next(err);
  }
};
