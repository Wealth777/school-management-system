const router = require("express").Router();
const authController = require("../controllers/adminAuth.controller.js");
const profileController = require("../controllers/adminProfile.controller.js");
const authenticateAdmin = require("../middleware/authenticateAdmin.js");
const validateRequest = require("../middleware/validateRequest.js");
const { authLimiter } = require("../config/rateLimiter.js");
const { loginSchema, profilePatchSchema } = require("../utils/adminValidation.js");

/**
 * @swagger
 * /admin/auth/login:
 *   post:
 *     tags: [Platform Owner]
 *     summary: Sign in as the Platform Owner
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email, example: owner@example.com }
 *               password: { type: string, format: password }
 *     responses:
 *       200:
 *         description: Login successful. Refresh token is set in an HTTP-only cookie.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiSuccess'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/AdminAuthData' }
 *       401:
 *         description: Invalid email or password.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 *       403:
 *         description: Admin account is inactive.
 *       422:
 *         description: Request validation failed.
 *       429:
 *         description: Too many login attempts.
 */
router.post("/auth/login", authLimiter, validateRequest({ body: loginSchema }), authController.login);

/**
 * @swagger
 * /admin/auth/refresh:
 *   post:
 *     tags: [Platform Owner]
 *     summary: Rotate the refresh token and issue a new access token
 *     description: Reads the refresh token from the HTTP-only adminRefreshToken cookie. Refresh tokens are single-use and rotate on success.
 *     security: [{ AdminRefreshCookie: [] }]
 *     responses:
 *       200:
 *         description: New access token issued and refresh cookie rotated.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiSuccess'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/AdminAuthData' }
 *       401:
 *         description: Missing, invalid, expired, or reused refresh token.
 *       403:
 *         description: Admin account is inactive.
 *       429:
 *         description: Too many refresh attempts.
 */
router.post("/auth/refresh", authLimiter, authController.refresh);

router.use(authenticateAdmin);

/**
 * @swagger
 * /admin/auth/me:
 *   get:
 *     tags: [Platform Owner]
 *     summary: Get the authenticated Platform Owner account
 *     security: [{ BearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Current Admin account.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiSuccess'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/AdminAccount' }
 *       401: { description: Authentication required or session expired }
 *       403: { description: Admin account is inactive or unauthorized }
 */
router.get("/auth/me", authController.me);

/**
 * @swagger
 * /admin/auth/logout:
 *   post:
 *     tags: [Platform Owner]
 *     summary: Log out the current Platform Owner session
 *     security: [{ BearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Session invalidated and refresh cookie cleared.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiSuccess' }
 *       401: { description: Authentication required }
 *       403: { description: Admin account is inactive or unauthorized }
 */
router.post("/auth/logout", authController.logout);

/**
 * @swagger
 * /admin/profile:
 *   get:
 *     tags: [Platform Owner]
 *     summary: Get the authenticated Platform Owner profile
 *     security: [{ BearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Admin profile and completion status.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiSuccess'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/AdminAccount' }
 *       401: { description: Authentication required }
 *       403: { description: Admin account is inactive or unauthorized }
 *   patch:
 *     tags: [Platform Owner]
 *     summary: Partially update the authenticated Platform Owner profile
 *     security: [{ BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Send one or more editable profile fields. Account credentials and role are not editable here.
 *             properties:
 *               firstName: { type: string, maxLength: 80 }
 *               middleName: { type: string, maxLength: 80 }
 *               lastName: { type: string, maxLength: 80 }
 *               displayName: { type: string, maxLength: 120 }
 *               profilePictureUrl: { type: string, format: uri }
 *               gender: { type: string, enum: [male, female, other, prefer_not_to_say] }
 *               dateOfBirth: { type: string, format: date }
 *               phoneNumber: { type: string, maxLength: 25 }
 *               alternativePhoneNumber: { type: string, maxLength: 25 }
 *               residentialAddress: { type: string, maxLength: 300 }
 *               city: { type: string, maxLength: 100 }
 *               state: { type: string, maxLength: 100 }
 *               country: { type: string, maxLength: 100 }
 *               postalCode: { type: string, maxLength: 20 }
 *               jobTitle: { type: string, maxLength: 120 }
 *               biography: { type: string, maxLength: 2000 }
 *               organizationName: { type: string, maxLength: 160 }
 *               linkedInUrl: { type: string, format: uri }
 *               personalWebsiteUrl: { type: string, format: uri }
 *     responses:
 *       200:
 *         description: Updated profile and completion status.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiSuccess'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/AdminAccount' }
 *       401: { description: Authentication required }
 *       403: { description: Admin account is inactive or unauthorized }
 *       422:
 *         description: Invalid, unexpected, or protected fields supplied.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 */
router.get("/profile", profileController.getProfile);
router.patch("/profile", validateRequest({ body: profilePatchSchema }), profileController.updateProfile);

module.exports = router;
