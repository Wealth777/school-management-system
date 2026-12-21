const env = require("./env.js");

module.exports = {
  cookieOptions: {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: "/",
  },
};
