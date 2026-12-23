const crypto = require("node:crypto");
const env = require("../../config/env.js");

const LOGO_FOLDER = "school-management/schools/logos";

function requireCloudinaryConfig() {
  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    throw new Error("Cloudinary storage is not configured");
  }
}

function signatureFor(parameters) {
  const payload = Object.keys(parameters)
    .sort()
    .map((key) => key + "=" + parameters[key])
    .join("&");

  return crypto
    .createHash("sha1")
    .update(payload + env.CLOUDINARY_API_SECRET)
    .digest("hex");
}

async function uploadSchoolLogo(file) {
  requireCloudinaryConfig();

  const timestamp = Math.floor(Date.now() / 1000);
  const parameters = { folder: LOGO_FOLDER, timestamp };
  const form = new FormData();

  form.append(
    "file",
    new Blob([file.buffer], { type: file.mimetype }),
    file.originalname || "school-logo",
  );
  form.append("folder", LOGO_FOLDER);
  form.append("timestamp", String(timestamp));
  form.append("api_key", env.CLOUDINARY_API_KEY);
  form.append("signature", signatureFor(parameters));

  const response = await fetch(
    "https://api.cloudinary.com/v1_1/" +
      encodeURIComponent(env.CLOUDINARY_CLOUD_NAME) +
      "/image/upload",
    { method: "POST", body: form },
  );
  const result = await response.json();

  if (!response.ok || !result.secure_url || !result.public_id) {
    throw new Error("Cloudinary logo upload failed");
  }

  return { logoUrl: result.secure_url, logoPublicId: result.public_id };
}

async function deleteSchoolLogo(publicId) {
  if (!publicId) return { result: "not_found" };
  requireCloudinaryConfig();

  const timestamp = Math.floor(Date.now() / 1000);
  const parameters = { public_id: publicId, timestamp };
  const form = new FormData();

  form.append("public_id", publicId);
  form.append("timestamp", String(timestamp));
  form.append("api_key", env.CLOUDINARY_API_KEY);
  form.append("signature", signatureFor(parameters));

  const response = await fetch(
    "https://api.cloudinary.com/v1_1/" +
      encodeURIComponent(env.CLOUDINARY_CLOUD_NAME) +
      "/image/destroy",
    { method: "POST", body: form },
  );
  const result = await response.json();

  if (!response.ok || !["ok", "not_found"].includes(result.result)) {
    throw new Error("Cloudinary logo deletion failed");
  }

  return result;
}

module.exports = { uploadSchoolLogo, deleteSchoolLogo, LOGO_FOLDER };
