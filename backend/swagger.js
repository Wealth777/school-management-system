const swaggerJsdoc = require("swagger-jsdoc");
const env = require("./config/env.js");

const options = {
  definition: {
    openapi: "3.0.3",

    info: {
      title: "School Management System API",
      version: "1.0.0",
      description: `
          API documentation for the School Management System.

          This platform supports nursery, primary, junior secondary,
          and senior secondary school administration.
        `,
    },

    servers: [
      {
        url: `http://localhost:${env.PORT}${env.API_PREFIX}`,
        description: "Development server",
      },
    ],

    tags: [
      {
        name: "System",
        description: "System and health endpoints",
      },
      {
        name: "Authentication",
        description: "Authentication and account access",
      },
      {
        name: "Students",
        description: "Student management",
      },
      {
        name: "Staff",
        description: "Staff management",
      },
      {
        name: "Academics",
        description: "Classes, subjects, sessions, and terms",
      },
      {
        name: "Finance",
        description: "Fees, payments, and financial records",
      },
    ],

    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },

  apis: [
    "./routes/*.js",
    "./controllers/*.js",
    "./docs/*.yaml",
    "./docs/*.yml",
  ],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
