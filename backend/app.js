const express = require("express");
const helmet = require("helmet");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const swaggerUi = require("swagger-ui-express");
const env = require("./config/env.js");
const cors = require("./config/cors.js");
const httpLogger = require("./config/httpLogger.js");
const { apiLimiter } = require("./config/rateLimiter.js");
const swagger = require("./swagger.js");
const health = require("./routes/healthRoutes.route.js");
const adminRoutes = require("./routes/admin/admin.routes.js");
const schoolRoutes = require("./routes/school/school.routes.js");
const notFound = require("./middleware/notFound.js");
const errorHandler = require("./middleware/errorHandler.js");
const { sendSuccess } = require("./utils/responseStruture.js");
const app = express();

if (env.TRUST_PROXY !== "false")
  app.set("trust proxy", env.TRUST_PROXY === "true" ? 1 : Number(env.TRUST_PROXY));

app.disable("x-powered-by");
app.use(helmet());
app.use(cors);
app.use(compression());
app.use(httpLogger);
app.use(express.json({ limit: env.BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: env.BODY_LIMIT }));
app.use(cookieParser());
app.use(env.API_PREFIX, apiLimiter);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swagger, {
  explorer: true,
  customSiteTitle: "School Management System API Docs",
}));
app.use(env.API_PREFIX + "/health", health);
app.use(env.API_PREFIX + "/admin", adminRoutes);
app.use(env.API_PREFIX + "/school", schoolRoutes);
app.get("/", (req, res) => sendSuccess(res, 200, "Welcome to the School Management System API", {
  documentation: "/api-docs",
  health: env.API_PREFIX + "/health",
}));
app.use(notFound);
app.use(errorHandler);
module.exports = app;
