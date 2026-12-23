const multer = require("multer");
const AppError = require("../utils/AppError.js");

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter(req, file, callback) {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(new AppError("School logo must be a JPEG, PNG, or WEBP image", 422));
    }
    return callback(null, true);
  },
});

module.exports = upload.single("logo");
