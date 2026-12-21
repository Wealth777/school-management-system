const router = require("express").Router();
const controller = require("../../controllers/school/schoolAuth.controller.js");
const validateRequest = require("../../middleware/validateRequest.js");
const { authLimiter } = require("../../config/rateLimiter.js");
const { setupSchema, loginSchema } = require("../../validators/school/schoolAuth.validator.js");

router.post("/auth/setup", authLimiter, validateRequest({ body: setupSchema }), controller.setup);
router.post("/auth/login", authLimiter, validateRequest({ body: loginSchema }), controller.login);
module.exports = router;
