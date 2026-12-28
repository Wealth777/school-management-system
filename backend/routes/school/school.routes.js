const router = require("express").Router();
const authController = require("../../controllers/school/schoolAuth.controller.js");
const registrationController = require("../../controllers/school/schoolRegistration.controller.js");
const onboardingController = require("../../controllers/school/proprietorOnboarding.controller.js");
const onboardingValidator = require("../../validators/school/proprietorOnboarding.validator.js");
const validateRequest = require("../../middleware/validateRequest.js");
const { authLimiter } = require("../../config/rateLimiter.js");
const schoolLogoUpload = require("../../middleware/schoolLogoUpload.js");
const authenticateSchool = require("../../middleware/authenticateSchool.js");
const resolveSchoolTenant = require("../../middleware/resolveSchoolTenant.js");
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

router.get("/onboarding/status", resolveSchoolTenant, onboardingController.status);
router.post("/onboarding/proprietor", resolveSchoolTenant, authLimiter, validateRequest({ body: onboardingValidator.submitSchema }), onboardingController.submit);
router.post("/onboarding/verify-email", resolveSchoolTenant, authLimiter, validateRequest({ body: onboardingValidator.verifySchema }), onboardingController.verify);
router.post("/onboarding/resend-verification", resolveSchoolTenant, authLimiter, validateRequest({ body: onboardingValidator.resendSchema }), onboardingController.resend);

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
  resolveSchoolTenant,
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
  resolveSchoolTenant,
  authLimiter,
  validateRequest({ body: proprietorLoginSchema }),
  authController.proprietorLogin,
);

router.post(
  "/auth/setup",
  resolveSchoolTenant,
  authLimiter,
  validateRequest({ body: setupSchema }),
  authController.setup,
);

router.post(
  "/auth/login",
  resolveSchoolTenant,
  authLimiter,
  validateRequest({ body: loginSchema }),
  authController.login,
);

module.exports = router;
