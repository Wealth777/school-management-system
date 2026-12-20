const path = require("node:path");
const swaggerJsdoc = require("swagger-jsdoc");
const env = require("./config/env.js");

const server = env.API_SERVER_URL
  ? { url: env.API_SERVER_URL, description: "Configured API server" }
  : env.IS_PRODUCTION
    ? null
    : {
        url: "http://localhost:" + env.PORT + env.API_PREFIX,
        description: "Development server",
      };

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
      {
        name: "Authentication",
        description: "Authentication and account access",
      },
      { name: "Students", description: "Student management" },
      { name: "Staff", description: "Staff management" },
      {
        name: "Academics",
        description: "Classes, subjects, sessions, and terms",
      },
      { name: "Finance", description: "Fees, payments, and financial records" },
    ],
    components: {
      securitySchemes: {
        BearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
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
