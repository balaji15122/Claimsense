// [ClaimSense] Deps: mongoose | Purpose: Mongoose schema for uploaded files, AES-256-GCM IV/tag, OCR flag, and extracted JSON.
const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['bill', 'policy', 'settlement'], required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    storageKey: { type: String, required: true },
    encryptionIv: { type: String, required: true },
    encryptionTag: { type: String, required: true },
    status: {
      type: String,
      enum: ['uploaded', 'processing', 'extracted', 'needs_input', 'failed'],
      default: 'uploaded'
    },
    ocrUsed: { type: Boolean, default: false },
    extractedJson: { type: mongoose.Schema.Types.Mixed, default: null },
    errorMessage: { type: String, default: '' },
    expiresAt: { type: Date, required: true, index: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Document', documentSchema);
