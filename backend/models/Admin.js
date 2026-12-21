const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema(
  {
    firstName: { 
      type: String, 
      trim: true, 
      maxlength: 80 
    },
    middleName: { 
      type: String, 
      trim: true, 
      maxlength: 80 
    },
    lastName: { 
      type: String, 
      trim: true, 
      maxlength: 80 
    },
    displayName: { 
      type: String, 
      trim: true, 
      maxlength: 120 
    },
    profilePictureUrl: { 
      type: String, 
      trim: true, 
      maxlength: 2048 
    },
    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer_not_to_say"],
    },
    dateOfBirth: { type: Date },
    phoneNumber: { 
      type: String, 
      trim: true, 
      maxlength: 25 
    },
    alternativePhoneNumber: { 
      type: String, 
      trim: true, 
      maxlength: 25 
    },
    residentialAddress: { 
      type: String, 
      trim: true, 
      maxlength: 300 
    },
    city: { 
      type: String, 
      trim: true, 
      maxlength: 100 
    },
    state: { 
      type: String, 
      trim: true, 
      maxlength: 100 
    },
    country: { 
      type: String, 
      trim: true, 
      maxlength: 100 
    },
    postalCode: { 
      type: String, 
      trim: true, 
      maxlength: 20 
    },
    jobTitle: { 
      type: String, 
      trim: true, 
      maxlength: 120 
    },
    biography: { 
      type: String, 
      trim: true, 
      maxlength: 2000 
    },
    organizationName: { 
      type: String, trim: true, 
      maxlength: 160 
    },
    linkedInUrl: { 
      type: String, 
      trim: true, 
      maxlength: 2048 
    },
    personalWebsiteUrl: { 
      type: String, 
      trim: true, 
      maxlength: 2048 
    },
  },
  { _id: false, minimize: false },
);

const adminSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 160 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { 
      type: String, 
      required: true, 
      select: false 
    },
    role: {
      type: String,
      enum: ["platform_owner"],
      default: "platform_owner",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "suspended", "disabled"],
      default: "active",
      required: true,
    },
    profile: { 
      type: profileSchema, 
      default: () => ({}) 
    },
    profileCompleted: { 
      type: Boolean, 
      default: false 
    },
    lastLoginAt: { 
      type: Date, 
      default: null 
    },
    profileUpdatedAt: { 
      type: Date, 
      default: null 
    },
    tokenVersion: { 
      type: Number, 
      default: 0, 
      elect: false 
    },
    refreshTokenHash: { 
      type: String, 
      default: null, 
      select: false 
    },
  },
  { timestamps: true, minimize: false, strict: "throw" },
);

adminSchema.index({ email: 1 }, { unique: true });
adminSchema.index({ role: 1 }, { unique: true });

module.exports = mongoose.models.Admin || mongoose.model("Admin", adminSchema);
