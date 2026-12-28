const path = require("node:path");
const swaggerJsdoc = require("swagger-jsdoc");
const env = require("./config/env.js");

const server = env.API_SERVER_URL
  ? { url: env.API_SERVER_URL, description: "Configured API server" }
  : env.IS_PRODUCTION
    ? null
    : { url: "http://localhost:" + env.PORT + env.API_PREFIX, description: "Development server" };

module.exports = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "School Management System API",
      version: "1.0.0",
      description: "API documentation for the multi-school management platform.",
    },
    servers: server ? [server] : [],
    tags: [
      { name: "System", description: "System and health endpoints" },
      { name: "Authentication", description: "Authentication and account access" },
      { name: "Platform Owner", description: "Platform Owner authentication, profile, and school management" },
      { name: "School Authentication", description: "Initial school administrator setup and login" },
      { name: "School Registration", description: "School registration, proprietor verification, and logo management" },
      { name: "Students", description: "Student management" },
      { name: "Staff", description: "Staff management" },
      { name: "Academics", description: "Classes, subjects, sessions, and terms" },
      { name: "Finance", description: "Fees, payments, and financial records" },
    ],
    components: {
      securitySchemes: {
        BearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
        AdminRefreshCookie: { type: "apiKey", in: "cookie", name: "adminRefreshToken" },
      },
      schemas: {
        ApiSuccess: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            message: { type: "string" },
            data: {},
            timestamp: { type: "string", format: "date-time" },
          },
        },
        ApiError: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            message: { type: "string" },
            errors: { nullable: true },
            timestamp: { type: "string", format: "date-time" },
          },
        },
        AdminProfileFields: {
          type: "object",
          properties: {
            firstName: { type: "string" },
            middleName: { type: "string", nullable: true },
            lastName: { type: "string" },
            displayName: { type: "string" },
            profilePictureUrl: { type: "string", format: "uri" },
            gender: { type: "string", enum: ["male", "female", "other", "prefer_not_to_say"] },
            dateOfBirth: { type: "string", format: "date-time" },
            phoneNumber: { type: "string" },
            alternativePhoneNumber: { type: "string" },
            residentialAddress: { type: "string" },
            city: { type: "string" },
            state: { type: "string" },
            country: { type: "string" },
            postalCode: { type: "string" },
            jobTitle: { type: "string" },
            biography: { type: "string" },
            organizationName: { type: "string" },
            linkedInUrl: { type: "string", format: "uri" },
            personalWebsiteUrl: { type: "string", format: "uri" },
          },
        },
        AdminAccount: {
          type: "object",
          properties: {
            id: { type: "string" },
            fullName: { type: "string" },
            email: { type: "string", format: "email" },
            role: { type: "string", enum: ["platform_owner"] },
            status: { type: "string", enum: ["active", "suspended", "disabled"] },
            profile: { $ref: "#/components/schemas/AdminProfileFields" },
            profileCompleted: { type: "boolean" },
            lastLoginAt: { type: "string", format: "date-time", nullable: true },
            profileUpdatedAt: { type: "string", format: "date-time", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        AdminAuthData: {
          type: "object",
          properties: {
            admin: { $ref: "#/components/schemas/AdminAccount" },
            accessToken: { type: "string" },
            tokenType: { type: "string", example: "Bearer" },
            expiresIn: { type: "string", example: "15m" },
          },
        },

        SchoolSummary: {
          type: "object",
          properties: {
            id: { type: "string" }, schoolId: { type: "string" }, name: { type: "string" },
            abbreviation: { type: "string", nullable: true }, schoolSlug: { type: "string", nullable: true },
            portalUrl: { type: "string", format: "uri", nullable: true },
            email: { type: "string", format: "email", nullable: true }, proprietorId: { type: "string", nullable: true }, phoneNumber: { type: "string" },
            status: { type: "string", enum: ["active", "suspended", "deactivated"] },
            registrationStatus: { type: "string", enum: ["pending", "approved", "rejected"] },
            registrationSource: { type: "string", enum: ["self_registration", "admin_created"] },
            proprietorOnboarding: { type: "object", properties: { status: { type: "string", enum: ["not_required", "pending", "awaiting_verification", "completed", "blocked"] }, invitedEmail: { type: "string", format: "email", nullable: true }, startedAt: { type: "string", format: "date-time", nullable: true }, completedAt: { type: "string", format: "date-time", nullable: true } } },
            categories: { type: "array", items: { type: "string" } },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        SchoolDetails: {
          allOf: [
            { $ref: "#/components/schemas/SchoolSummary" },
            { type: "object", properties: {
              location: { type: "object" }, proprietor: { type: "object" },
              schoolSlugHistory: { type: "array", items: { type: "object", properties: {
                previousSlug: { type: "string" }, newSlug: { type: "string" },
                actorId: { type: "string" }, changedAt: { type: "string", format: "date-time" },
              } } },
              configuration: { type: "object" }, review: { type: "object" },
              operations: { type: "object" }, administrator: { type: "object", nullable: true },
              activitySummary: { type: "object", nullable: true },
            } },
          ],
        },
        SchoolActivity: {
          type: "object",
          properties: {
            id: { type: "string" }, schoolId: { type: "string", nullable: true },
            actorId: { type: "string", nullable: true }, actorRole: { type: "string" },
            action: { type: "string" }, description: { type: "string" },
            metadata: { type: "object" }, ipAddress: { type: "string", nullable: true },
            userAgent: { type: "string", nullable: true }, createdAt: { type: "string", format: "date-time" },
          },
        },
        SchoolStatistics: {
          type: "object",
          properties: {
            totalSchools: { type: "integer" }, activeSchools: { type: "integer" },
            suspendedSchools: { type: "integer" }, deactivatedSchools: { type: "integer" },
            pendingRegistrations: { type: "integer" }, approvedRegistrations: { type: "integer" },
            rejectedRegistrations: { type: "integer" }, selfRegisteredSchools: { type: "integer" },
            adminCreatedSchools: { type: "integer" }, registeredThisMonth: { type: "integer" },
          },
        },
        SchoolAdminAuthData: {
          type: "object",
          properties: {
            administrator: { type: "object" }, school: { type: "object" },
            accessToken: { type: "string" }, tokenType: { type: "string" },
            expiresIn: { type: "string" },
          },
        },

        SchoolListData: {
          type: "object",
          properties: {
            items: { type: "array", items: { $ref: "#/components/schemas/SchoolSummary" } },
            pagination: { type: "object", properties: {
              page: { type: "integer" }, limit: { type: "integer" }, total: { type: "integer" }, pages: { type: "integer" },
            } },
          },
        },
        SchoolActivityListData: {
          type: "object",
          properties: {
            items: { type: "array", items: { $ref: "#/components/schemas/SchoolActivity" } },
            pagination: { type: "object", properties: {
              page: { type: "integer" }, limit: { type: "integer" }, total: { type: "integer" }, pages: { type: "integer" },
            } },
          },
        },
        SchoolCreateData: {
          type: "object",
          properties: {
            school: { $ref: "#/components/schemas/SchoolDetails" },
            administratorSetup: { type: "object", properties: {
              status: { type: "string", example: "invited" },
              method: { type: "string", example: "manual_secure_link" },
              setupToken: { type: "string" },
              expiresAt: { type: "string", format: "date-time" },
            } },
          },
        },
      },
    },
  },
  apis: [
    path.join(__dirname, "routes", "**", "*.js"),
    path.join(__dirname, "controllers", "**", "*.js"),
    path.join(__dirname, "docs", "*.yaml"),
    path.join(__dirname, "docs", "*.yml"),
  ],
});
