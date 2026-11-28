// [ClaimSense] Deps: mongoose | Purpose: Mongoose schema for generated A4 PDF report versions and encrypted storage keys.
const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    storageKey: { type: String, required: true },
    encryptionIv: { type: String, required: true },
    encryptionTag: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    version: { type: Number, default: 1 },
    expiresAt: { type: Date, required: true, index: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);
