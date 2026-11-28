// [ClaimSense] Deps: mongoose | Purpose: Mongoose schema for reconciled line items, totals, category breakdown, next steps, and tokens.
const mongoose = require('mongoose');

const lineItemSchema = new mongoose.Schema(
  {
    itemId: { type: String, required: true },
    billRef: { type: String, default: '' },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'room_rent',
        'icu',
        'medicines',
        'consumables',
        'diagnostics',
        'doctor_fees',
        'surgery_ot',
        'other'
      ],
      default: 'other'
    },
    billedAmount: { type: Number, required: true, default: 0 },
    claimedAmount: { type: Number, required: true, default: 0 },
    settledAmount: { type: Number, required: true, default: 0 },
    expectedPayable: { type: Number, required: true, default: 0 },
    deductedAmount: { type: Number, required: true, default: 0 },
    gapAmount: { type: Number, required: true, default: 0 },
    insurerReason: { type: String, default: '' },
    verdict: {
      type: String,
      enum: ['justified', 'questionable', 'likely_wrongful', 'fully_settled'],
      default: 'fully_settled'
    },
    policyClause: { type: String, default: '' },
    pageRef: { type: String, default: '' },
    reasoning: { type: String, default: '' },
    confidence: { type: Number, min: 0, max: 1, default: 0.85 },
    calculationTrace: {
      formula: { type: String, default: '' },
      inputs: { type: mongoose.Schema.Types.Mixed, default: {} },
      notes: { type: String, default: '' }
    }
  },
  { _id: false }
);

const categoryBreakdownSchema = new mongoose.Schema(
  {
    category: { type: String, required: true },
    label: { type: String, required: true },
    billed: { type: Number, required: true },
    settled: { type: Number, required: true },
    gap: { type: Number, required: true }
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lineItems: { type: [lineItemSchema], default: [] },
    totals: {
      billed: { type: Number, default: 0 },
      claimed: { type: Number, default: 0 },
      settled: { type: Number, default: 0 },
      expectedPayable: { type: Number, default: 0 },
      recoverableConservative: { type: Number, default: 0 },
      recoverableOptimistic: { type: Number, default: 0 }
    },
    categoryBreakdown: { type: [categoryBreakdownSchema], default: [] },
    gapSummary: { type: String, default: '' },
    policySummary: { type: mongoose.Schema.Types.Mixed, default: {} },
    reconciliationMeta: { type: mongoose.Schema.Types.Mixed, default: {} },
    nextSteps: {
      grievanceLetterDraft: { type: String, default: '' },
      escalationPath: { type: [String], default: [] },
      requiredDocuments: { type: [String], default: [] },
      timelines: { type: [String], default: [] }
    },
    confidence: { type: Number, min: 0, max: 1, default: 0.85 },
    modelUsed: { type: String, default: 'mock' },
    tokenUsage: {
      inputTokens: { type: Number, default: 0 },
      outputTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Analysis', analysisSchema);
