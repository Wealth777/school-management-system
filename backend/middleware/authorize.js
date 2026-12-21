const AppError = require("../utils/AppError.js");

module.exports =
  ({ roles = [], permissions = [] } = {}) =>
  (req, res, next) => {
    if (!req.auth) return next(new AppError("Authentication required", 401));

    const userRoles = Array.isArray(req.auth.roles)
      ? req.auth.roles
      : req.auth.role
        ? [req.auth.role]
        : [];

    const userPermissions = Array.isArray(req.auth.permissions)
      ? req.auth.permissions
      : [];
      
    if (
      (roles.length && !roles.some((r) => userRoles.includes(r))) ||
      (permissions.length &&
        !permissions.every((p) => userPermissions.includes(p)))
    )
      return next(
        new AppError("You do not have permission to perform this action", 403),
      );
    return next();
  };
