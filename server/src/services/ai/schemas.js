// [ClaimSense] Deps: zod | Purpose: Strict Zod schemas validating all AI extraction and gap-analysis JSON responses.
const { z } = require('zod');

const categoryEnum = z.enum([
  'room_rent',
  'icu',
  'medicines',
  'consumables',
  'diagnostics',
  'doctor_fees',
  'surgery_ot',
  'other'
]);

const missingInputItemSchema = z.object({
  field: z.string(),
  label: z.string(),
  reason: z.string(),
  valueType: z.enum(['number', 'text', 'boolean']).default('text')
});

const billExtractionSchema = z.object({
  needs_user_input: z.boolean().default(false),
  missing_inputs: z.array(missingInputItemSchema).default([]),
  hospitalName: z.string().default(''),
  billDate: z.string().default(''),
  invoiceNumber: z.string().default(''),
  roomCategory: z.string().default(''),
  roomDays: z.number().nonnegative().default(0),
  dailyRoomRate: z.number().nonnegative().default(0),
  lineItems: z
    .array(
      z.object({
        description: z.string(),
        category: categoryEnum.default('other'),
        qty: z.number().nonnegative().default(1),
        unitPrice: z.number().nonnegative().default(0),
        amount: z.number().nonnegative(),
        tax: z.number().nonnegative().default(0)
      })
    )
    .default([]),
  subtotal: z.number().nonnegative().default(0),
  taxTotal: z.number().nonnegative().default(0),
  grandTotal: z.number().nonnegative().default(0)
});

const policyExtractionSchema = z.object({
  needs_user_input: z.boolean().default(false),
  missing_inputs: z.array(missingInputItemSchema).default([]),
  insurerName: z.string().default(''),
  policyName: z.string().default(''),
  sumInsured: z.number().nonnegative().default(0),
  roomRentLimitType: z.enum(['percent_sum_insured', 'fixed_per_day', 'no_cap', 'unknown']).default('unknown'),
  roomRentLimitValue: z.number().nonnegative().default(0),
  roomRentDailyCapAmount: z.number().nonnegative().default(0),
  proportionateDeductionApplicable: z.boolean().default(true),
  icuLimitPerDay: z.number().nonnegative().default(0),
  copayPercent: z.number().min(0).max(100).default(0),
  deductibleAmount: z.number().nonnegative().default(0),
  subLimits: z
    .array(
      z.object({
        category: categoryEnum,
        description: z.string(),
        capAmount: z.number().nonnegative(),
        clauseRef: z.string().default(''),
        pageRef: z.string().default('')
      })
    )
    .default([]),
  waitingPeriods: z.array(z.string()).default([]),
  exclusions: z.array(z.string()).default([]),
  nonPayableItems: z.array(z.string()).default([]),
  preHospitalizationDays: z.number().nonnegative().default(30),
  postHospitalizationDays: z.number().nonnegative().default(60),
  riders: z.array(z.string()).default([]),
  networkHospitalRules: z.string().default(''),
  clauses: z
    .array(
      z.object({
        clauseId: z.string(),
        title: z.string(),
        exactText: z.string(),
        pageNumber: z.string().default('1')
      })
    )
    .default([])
});

const settlementExtractionSchema = z.object({
  needs_user_input: z.boolean().default(false),
  missing_inputs: z.array(missingInputItemSchema).default([]),
  referenceNumber: z.string().default(''),
  settlementDate: z.string().default(''),
  totalClaimed: z.number().nonnegative().default(0),
  totalApproved: z.number().nonnegative().default(0),
  tdsAdjustment: z.number().nonnegative().default(0),
  finalSettledAmount: z.number().nonnegative().default(0),
  items: z
    .array(
      z.object({
        description: z.string(),
        category: categoryEnum.default('other'),
        claimedAmount: z.number().nonnegative().default(0),
        approvedAmount: z.number().nonnegative().default(0),
        deductedAmount: z.number().nonnegative().default(0),
        statedReason: z.string().default('')
      })
    )
    .default([])
});

const gapAnalysisItemSchema = z.object({
  itemId: z.string(),
  verdict: z.enum(['justified', 'questionable', 'likely_wrongful', 'fully_settled']),
  policyClause: z.string().default(''),
  pageRef: z.string().default(''),
  reasoning: z.string(),
  confidence: z.number().min(0).max(1)
});

const gapAnalysisResponseSchema = z.object({
  items: z.array(gapAnalysisItemSchema),
  overallSummary: z.string(),
  overallConfidence: z.number().min(0).max(1),
  nextSteps: z.object({
    grievanceLetterDraft: z.string(),
    escalationPath: z.array(z.string()),
    requiredDocuments: z.array(z.string()),
    timelines: z.array(z.string())
  })
});

module.exports = {
  categoryEnum,
  billExtractionSchema,
  policyExtractionSchema,
  settlementExtractionSchema,
  gapAnalysisResponseSchema
};
