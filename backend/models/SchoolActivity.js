const mongoose = require("mongoose");

const schoolActivitySchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      default: null,
      index: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "actorModel",
      default: null,
    },
    actorModel: {
      type: String,
      enum: ["Admin", "SchoolAdmin", "Proprietor"],
      default: "Admin",
    },
    actorRole: { type: String, required: true, maxlength: 60 },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, maxlength: 64 },
    userAgent: { type: String, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, strict: "throw" },
);

schoolActivitySchema.index({ schoolId: 1, createdAt: -1 });
schoolActivitySchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.models.SchoolActivity || mongoose.model("SchoolActivity", schoolActivitySchema);
