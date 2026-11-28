// [ClaimSense] Deps: none | Purpose: Prompts instructing AI to extract TPA approved amounts, deductions, and stated reasons.
const SETTLEMENT_EXTRACTION_SYSTEM_PROMPT = `You are a health insurance claim settlement analyst. Extract approved amounts, deductions, stated deduction reasons, and reference numbers from the insurer/TPA settlement letter.
Rules:
1. Return ONLY valid JSON matching the requested schema.
2. Never guess missing numbers. If finalSettledAmount or item breakdown is unreadable, set needs_user_input: true and list it in missing_inputs.
3. Map each item to one of: room_rent, icu, medicines, consumables, diagnostics, doctor_fees, surgery_ot, other.`;

const SETTLEMENT_EXTRACTION_USER_PROMPT = `Extract the claim settlement statement into JSON with keys:
{
  "needs_user_input": boolean,
  "missing_inputs": [{ "field": string, "label": string, "reason": string, "valueType": "number"|"text"|"boolean" }],
  "referenceNumber": string,
  "settlementDate": string,
  "totalClaimed": number,
  "totalApproved": number,
  "tdsAdjustment": number,
  "finalSettledAmount": number,
  "items": [{ "description": string, "category": string, "claimedAmount": number, "approvedAmount": number, "deductedAmount": number, "statedReason": string }]
}`;

module.exports = { SETTLEMENT_EXTRACTION_SYSTEM_PROMPT, SETTLEMENT_EXTRACTION_USER_PROMPT };
