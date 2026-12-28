const mongoose = require("mongoose");

const contactSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true, maxlength: 160 },
    email: { type: String, lowercase: true, trim: true, maxlength: 254 },
    phoneNumber: { type: String, trim: true, maxlength: 25 },
    contactAddress: { type: String, trim: true, maxlength: 300 },
  },
  { _id: false },
);

const locationSchema = new mongoose.Schema(
  {
    country: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    localGovernmentArea: { type: String, trim: true, maxlength: 120 },
    city: { type: String, trim: true, maxlength: 100 },
    address: { type: String, trim: true, maxlength: 300 },
    postalCode: { type: String, trim: true, maxlength: 20 },
  },
  { _id: false },
);

const reviewHistorySchema = new mongoose.Schema(
  {
    from: { type: String, enum: ["pending", "approved", "rejected"] },
    to: { type: String, enum: ["pending", "approved", "rejected"], required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
    reason: { type: String, trim: true, maxlength: 1000 },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const schoolSlugHistorySchema = new mongoose.Schema(
  {
    previousSlug: { type: String, required: true, trim: true, lowercase: true },
    newSlug: { type: String, required: true, trim: true, lowercase: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const schoolSchema = new mongoose.Schema(
  {
    schoolId: { type: String, required: true, unique: true, immutable: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    abbreviation: { type: String, trim: true, uppercase: true, maxlength: 20 },
    // Optional for legacy records until the slug backfill migration has run.
    schoolSlug: {
      type: String,
      trim: true,
      lowercase: true,
      minlength: 2,
      maxlength: 50,
      match: /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
      default: null,
    },
    portalUrl: { type: String, trim: true, maxlength: 2048, default: null },
    schoolSlugHistory: { type: [schoolSlugHistorySchema], default: [] },
    schoolType: { type: String, trim: true, maxlength: 80 },
    email: { type: String, lowercase: true, trim: true, maxlength: 254, default: null },
    phoneNumber: { type: String, required: true, trim: true, maxlength: 25 },
    alternativePhoneNumber: { type: String, trim: true, maxlength: 25 },
    website: { type: String, trim: true, maxlength: 2048 },
    logoUrl: { type: String, trim: true, maxlength: 2048, default: null },
    logoPublicId: { type: String, trim: true, maxlength: 255, default: null },
    location: { type: locationSchema, default: () => ({}) },
    proprietorId: { type: mongoose.Schema.Types.ObjectId, ref: "Proprietor", default: null, index: true },
    proprietorOnboarding: {
      status: { type: String, enum: ["not_required", "pending", "awaiting_verification", "completed", "blocked"], default: "not_required", index: true },
      invitedEmail: { type: String, lowercase: true, trim: true, maxlength: 254, default: null },
      startedAt: { type: Date, default: null }, completedAt: { type: Date, default: null },
      blockedAt: { type: Date, default: null }, blockedReason: { type: String, trim: true, maxlength: 1000, default: null },
    },
    proprietor: { type: contactSchema, default: () => ({}) },
    configuration: {
      categories: [{ type: String, enum: ["nursery", "primary", "jss", "sss"] }],
      academicStructure: { type: mongoose.Schema.Types.Mixed, default: [] },
      academicSession: { type: String, trim: true, maxlength: 40 },
      timezone: { type: String, trim: true, maxlength: 80, default: "Africa/Lagos" },
      registrationNumber: { type: String, trim: true, maxlength: 80 },
    },
    registrationSource: {
      type: String,
      enum: ["self_registration", "admin_created"],
      default: "admin_created",
      required: true,
    },
    registrationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "suspended", "deactivated"],
      default: "active",
      required: true,
      index: true,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
    reviewHistory: { type: [reviewHistorySchema], default: [] },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, maxlength: 1000, default: null },
    suspendedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
    suspendedAt: { type: Date, default: null },
    suspensionReason: { type: String, trim: true, maxlength: 1000, default: null },
    deactivatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
    deactivatedAt: { type: Date, default: null },
    deactivationReason: { type: String, trim: true, maxlength: 1000, default: null },
    activatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
    activatedAt: { type: Date, default: null },
  },
  { timestamps: true, minimize: false, strict: "throw" },
);

schoolSchema.index({ schoolSlug: 1 }, { unique: true, partialFilterExpression: { schoolSlug: { $type: "string" } }, name: "unique_school_slug" });
schoolSchema.index({ name: 1 });
schoolSchema.index({ "configuration.registrationNumber": 1 }, { sparse: true });
schoolSchema.index({ registrationSource: 1, createdAt: -1 });
schoolSchema.index({ "location.country": 1, "location.state": 1 });
schoolSchema.index({ registrationStatus: 1, status: 1, createdAt: -1 });

module.exports = mongoose.models.School || mongoose.model("School", schoolSchema);
