const router = require("express").Router();
const authController = require("../../controllers/admin/adminAuth.controller.js");
const profileController = require("../../controllers/admin/adminProfile.controller.js");
const authenticateAdmin = require("../../middleware/authenticateAdmin.js");
const validateRequest = require("../../middleware/validateRequest.js");
const { authLimiter } = require("../../config/rateLimiter.js");
const { loginSchema, profilePatchSchema } = require("../../validators/admin/adminAuth.validator.js");
const schoolRoutes = require("./adminSchool.routes.js");
const schoolController = require("../../controllers/admin/adminSchool.controller.js");
const { activitiesSchema } = require("../../validators/admin/adminSchool.validator.js");

router.post("/auth/login", authLimiter, validateRequest({ body: loginSchema }), authController.login);
router.post("/auth/refresh", authLimiter, authController.refresh);
router.use(authenticateAdmin);
router.get("/auth/me", authController.me);
router.post("/auth/logout", authController.logout);
router.get("/profile", profileController.getProfile);
router.patch("/profile", validateRequest({ body: profilePatchSchema }), profileController.updateProfile);
router.get("/activities", validateRequest({ query: activitiesSchema }), schoolController.platformActivities);
router.use("/schools", schoolRoutes);

module.exports = router;
