const router = require("express").Router();
const mongoose = require("mongoose");
const env = require("../config/env.js");
const { isDatabaseReady } = require("../config/database.js");
const { sendSuccess, sendError } = require("../utils/responseStruture.js");

router.get("/live", (req, res) =>
  sendSuccess(res, 200, "Application is alive", {
    status: "alive",
    environment: env.NODE_ENV,
    uptime: process.uptime(),
  }),
);

router.get("/ready", (req, res) =>
  isDatabaseReady()
    ? sendSuccess(res, 200, "Application is ready", {
        status: "ready",
        database: "connected",
      })
    : sendError(res, 503, "Application is not ready", {
        database:
          mongoose.connection.readyState === 2 ? "connecting" : "disconnected",
      }),
);

router.get("/", (req, res) =>
  sendSuccess(res, 200, "School Management System API is running", {
    status: isDatabaseReady() ? "ready" : "degraded",
    environment: env.NODE_ENV,
  }),
);

module.exports = router;
