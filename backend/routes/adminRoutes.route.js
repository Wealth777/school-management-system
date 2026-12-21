const router = require("express").Router();
const authController = require("../controllers/adminAuth.controller.js");
const profileController = require("../controllers/adminProfile.controller.js");
const authenticateAdmin = require("../middleware/authenticateAdmin.js");
const validateRequest = require("../middleware/validateRequest.js");
const { authLimiter } = require("../config/rateLimiter.js");
const { loginSchema, profilePatchSchema } = require("../utils/adminValidation.js");


router.post("/auth/login", authLimiter, validateRequest({ body: loginSchema }), authController.login);


router.post("/auth/logout", authController.logout);


router.get("/profile", profileController.getProfile);
router.patch("/profile", validateRequest({ body: profilePatchSchema }), profileController.updateProfile);

module.exports = router;
