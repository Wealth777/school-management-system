const mongoose = require("mongoose");

const proprietorSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 160 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phoneNumber: { type: String, trim: true, maxlength: 25, default: null },
    passwordHash: { type: String, select: false, default: null },
    emailVerifiedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["active", "suspended", "disabled"],
      default: "active",
      required: true,
    },
    tokenVersion: { type: Number, default: 0, select: false },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, strict: "throw" },
);

proprietorSchema.index({ email: 1 }, { unique: true });

module.exports =
  mongoose.models.Proprietor || mongoose.model("Proprietor", proprietorSchema);
