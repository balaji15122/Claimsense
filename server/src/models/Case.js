// [ClaimSense] Deps: mongoose | Purpose: Mongoose schema for claim cases, consent timestamp, pipeline status, and retention expiry.
const mongoose = require('mongoose');

const missingInputSchema = new mongoose.Schema(
  {
    field: { type: String, required: true },
    label: { type: String, required: true },
    documentType: { type: String, enum: ['bill', 'policy', 'settlement'], required: true },
    reason: { type: String, required: true },
    valueType: { type: String, enum: ['number', 'text', 'boolean'], default: 'text' }
  },
  { _id: false }
);

const caseSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    caseCode: { type: String, required: true, unique: true },
    patientName: { type: String, required: true, trim: true, maxlength: 150 },
    insurer: { type: String, required: true, trim: true, maxlength: 150 },
    policyNumber: { type: String, required: true, trim: true, maxlength: 100 },
    claimNumber: { type: String, required: true, trim: true, maxlength: 100 },
    hospital: { type: String, required: true, trim: true, maxlength: 200 },
    admissionDate: { type: Date, required: true },
    dischargeDate: { type: Date, required: true },
    currency: { type: String, enum: ['INR', 'USD'], default: 'INR' },
    consentGivenAt: { type: Date, default: null },
    status: {
      type: String,
      enum: [
        'draft',
        'queued',
        'extracting',
        'understanding_policy',
        'reconciling',
        'finding_gaps',
        'building_report',
        'needs_user_input',
        'completed',
        'failed'
      ],
      default: 'draft'
    },
    currentStepMessage: { type: String, default: '' },
    errorMessage: { type: String, default: '' },
    missingInputs: { type: [missingInputSchema], default: [] },
    userOverrides: { type: mongoose.Schema.Types.Mixed, default: {} },
    expiresAt: { type: Date, required: true, index: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Case', caseSchema);
