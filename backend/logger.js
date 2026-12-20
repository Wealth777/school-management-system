const fs = require("node:fs");
const path = require("node:path");
const winston = require("winston");
const env = require("./config/env.js");
const dir = path.join(__dirname, "logs");

try {
  fs.mkdirSync(dir, { recursive: true });
} catch (e) {
  process.stderr.write("Log directory unavailable: " + e.message + "\n");
}

const redact = winston.format((info) => {
  const keys = /(password|token|secret|authorization|cookie|database_url|refresh)/i;

  const walk = (v) => {
    if (Array.isArray(v)) return v.map(walk);

    if (v && typeof v === "object") {
      for (const k of Object.keys(v))
        v[k] = keys.test(k) ? "[REDACTED]" : walk(v[k]);
    }

    return v;
  };

  return walk(info);
});

module.exports = winston.createLogger({
  level: env.LOG_LEVEL,
  format: winston.format.combine(
    redact(),
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  transports: [
    new winston.transports.Console(),
    ...(fs.existsSync(dir)
      ? [
          new winston.transports.File({
            filename: path.join(dir, "error.log"),
            level: "error",
          }),
          new winston.transports.File({
            filename: path.join(dir, "combined.log"),
          }),
        ]
      : []),
  ],
});
