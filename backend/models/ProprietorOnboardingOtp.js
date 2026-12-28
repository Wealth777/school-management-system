const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
  proprietorId: { type: mongoose.Schema.Types.ObjectId, ref: "Proprietor", required: true },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  codeHash: { type: String, required: true, select: false },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0, min: 0, max: 5 },
  consumedAt: { type: Date, default: null },
  lastSentAt: { type: Date, required: true },
}, { timestamps: true, strict: "throw" });
schema.index({ schoolId: 1, email: 1 }, { unique: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
module.exports = mongoose.models.ProprietorOnboardingOtp || mongoose.model("ProprietorOnboardingOtp", schema);
