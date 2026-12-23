const router = require("express").Router();
const authController = require("../../controllers/school/schoolAuth.controller.js");
const registrationController = require("../../controllers/school/schoolRegistration.controller.js");
const validateRequest = require("../../middleware/validateRequest.js");
const { authLimiter } = require("../../config/rateLimiter.js");
const schoolLogoUpload = require("../../middleware/schoolLogoUpload.js");
const authenticateSchool = require("../../middleware/authenticateSchool.js");
const {
  setupSchema,
  loginSchema,
  proprietorPasswordSchema,
  proprietorLoginSchema,
} = require("../../validators/school/schoolAuth.validator.js");
const {
  registrationSchema,
  verificationSchema,
  resendVerificationSchema,
} = require("../../validators/school/schoolRegistration.validator.js");

router.post(
  "/register",
  authLimiter,
  schoolLogoUpload,
  validateRequest({ body: registrationSchema }),
  registrationController.register,
);

router.post(
  "/auth/verify-email",
  authLimiter,
  validateRequest({ body: verificationSchema }),
  registrationController.verifyEmail,
);

router.post(
  "/auth/resend-verification",
  authLimiter,
  validateRequest({ body: resendVerificationSchema }),
  registrationController.resendVerification,
);

router.post(
  "/auth/proprietor-logout",
  authenticateSchool,
  authController.proprietorLogout,
);

router.post(
  "/auth/set-proprietor-password",
  authLimiter,
  validateRequest({ body: proprietorPasswordSchema }),
  authController.setProprietorPassword,
);

router.post(
  "/auth/proprietor-login",
  authLimiter,
  validateRequest({ body: proprietorLoginSchema }),
  authController.proprietorLogin,
);

router.post(
  "/auth/setup",
  authLimiter,
  validateRequest({ body: setupSchema }),
  authController.setup,
);

router.post(
  "/auth/login",
  authLimiter,
  validateRequest({ body: loginSchema }),
  authController.login,
);

module.exports = router;
