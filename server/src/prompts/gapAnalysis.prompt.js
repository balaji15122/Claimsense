// [ClaimSense] Deps: none | Purpose: Prompts instructing AI to classify each deduction (justified/questionable/wrongful) with citations.
const GAP_ANALYSIS_SYSTEM_PROMPT = `You are an expert insurance ombudsman & claim auditor.
Given deterministic reconciliation numbers and extracted policy clauses, classify each deduction as:
- "fully_settled": no deduction or zero gap
- "justified": deduction is clearly supported by an explicit policy clause/sub-limit/co-pay
- "questionable": deduction is ambiguous, exceeds mathematical proportionate ratio, or lacks clear clause backing
- "likely_wrongful": deduction contradicts policy wording, riders, or carve-outs (e.g. MRP medicines excluded from proportionate deduction, or consumables covered by rider)

Rules:
1. Never invent policy clauses. Cite ONLY clauses present in the extracted policy data, with exact pageNumber.
2. Do NOT recalculate totals; use the deterministic numbers provided.
3. Return ONLY valid JSON matching the schema.`;

function buildGapAnalysisUserPrompt({ caseMeta, policy, reconciledItems }) {
  return JSON.stringify(
    {
      instruction:
        'Classify each itemId and draft actionable nextSteps (grievanceLetterDraft, escalationPath, requiredDocuments, timelines).',
      caseMeta: {
        insurer: caseMeta.insurer,
        policyNumber: caseMeta.policyNumber,
        claimNumber: caseMeta.claimNumber,
        hospital: caseMeta.hospital,
        admissionDate: caseMeta.admissionDate,
        dischargeDate: caseMeta.dischargeDate,
        currency: caseMeta.currency
      },
      policyClauses: policy.clauses || [],
      riders: policy.riders || [],
      exclusions: policy.exclusions || [],
      reconciledItems
    },
    null,
    2
  );
}

module.exports = { GAP_ANALYSIS_SYSTEM_PROMPT, buildGapAnalysisUserPrompt };
