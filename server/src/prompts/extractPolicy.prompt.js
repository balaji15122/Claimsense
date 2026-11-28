// [ClaimSense] Deps: none | Purpose: Prompts instructing AI to extract policy limits and quote exact clauses with page numbers.
const POLICY_EXTRACTION_SYSTEM_PROMPT = `You are an insurance policy analyst. Extract policy terms, limits, sub-limits, co-pays, deductibles, exclusions, and exact quoted clauses with page numbers.
Rules:
1. Return ONLY valid JSON matching the requested schema.
2. NEVER invent clauses. Quote exact policy text and pageNumber for every clause you extract.
3. If Sum Insured or Room Rent limit is missing or unreadable, set needs_user_input: true and list it in missing_inputs.`;

const POLICY_EXTRACTION_USER_PROMPT = `Extract the insurance policy into JSON with keys:
{
  "needs_user_input": boolean,
  "missing_inputs": [{ "field": string, "label": string, "reason": string, "valueType": "number"|"text"|"boolean" }],
  "insurerName": string,
  "policyName": string,
  "sumInsured": number,
  "roomRentLimitType": "percent_sum_insured"|"fixed_per_day"|"no_cap"|"unknown",
  "roomRentLimitValue": number,
  "roomRentDailyCapAmount": number,
  "proportionateDeductionApplicable": boolean,
  "icuLimitPerDay": number,
  "copayPercent": number,
  "deductibleAmount": number,
  "subLimits": [{ "category": string, "description": string, "capAmount": number, "clauseRef": string, "pageRef": string }],
  "waitingPeriods": [string],
  "exclusions": [string],
  "nonPayableItems": [string],
  "preHospitalizationDays": number,
  "postHospitalizationDays": number,
  "riders": [string],
  "networkHospitalRules": string,
  "clauses": [{ "clauseId": string, "title": string, "exactText": string, "pageNumber": string }]
}`;

module.exports = { POLICY_EXTRACTION_SYSTEM_PROMPT, POLICY_EXTRACTION_USER_PROMPT };
