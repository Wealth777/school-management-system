const mongoose = require("mongoose");

const schoolAdminSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true,
      index: true,
    },
    fullName: { type: String, required: true, trim: true, maxlength: 160 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phoneNumber: { type: String, trim: true, maxlength: 25 },
    role: {
      type: String,
      enum: ["school_admin"],
      default: "school_admin",
      required: true,
    },
    status: {
      type: String,
      enum: ["invited", "active", "suspended", "disabled"],
      default: "invited",
      required: true,
    },
    passwordHash: { type: String, select: false, default: null },
    setupTokenHash: { type: String, select: false, default: null },
    setupTokenExpiresAt: { type: Date, default: null },
    tokenVersion: { type: Number, default: 0, select: false },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

schoolAdminSchema.index({ schoolId: 1, email: 1 }, { unique: true });

module.exports = mongoose.models.SchoolAdmin || mongoose.model("SchoolAdmin", schoolAdminSchema);
