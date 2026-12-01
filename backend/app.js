const express = require("express");
const helmet = require("helmet");
const compression = require("compression");
const swaggerUi = require("swagger-ui-express");

const env = require("./config/env.js");
const corsMiddleware = require("./config/cors.js");
const httpLogger = require("./config/httpLogger.js");
const apiLimiter = require("./config/rateLimiter.js");

const swaggerSpec = require("./swagger.js");

const healthRoutes = require("./routes/healthRoutes.route.js");

const notFound = require("./middleware/notFound.js");
const errorHandler = require("./middleware/errorHandler.js");

const { sendSuccess } = require("./utils/responseStruture");

const app = express();

if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(helmet());

app.use(corsMiddleware);

app.use(httpLogger);

app.use(compression());

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.disable("x-powered-by");

app.use(env.API_PREFIX, apiLimiter);

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customSiteTitle: "School Management System API Docs",
  }),
);

app.use(`${env.API_PREFIX}/health`, healthRoutes);

app.get("/", (req, res) => {
  sendSuccess(res, true, 200, "Welcome to the School Management System API", {
    documentation: "/api-docs",
    health: `${env.API_PREFIX}/health`,
  });
});

app.use(notFound);

app.use(errorHandler);

module.exports = app;
