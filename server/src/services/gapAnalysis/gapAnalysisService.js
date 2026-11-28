// [ClaimSense] Deps: zod | Purpose: Classifies deductions via AI and computes conservative vs. optimistic recoverable totals.
const env = require('../../config/env');
const { callAiStructured } = require('../ai/aiClient');
const { gapAnalysisResponseSchema } = require('../ai/schemas');
const { getMockGapAnalysis } = require('../ai/mockResponses');
const {
  GAP_ANALYSIS_SYSTEM_PROMPT,
  buildGapAnalysisUserPrompt
} = require('../../prompts/gapAnalysis.prompt');

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

async function runGapAnalysis({ caseDoc, policy, reconciliation }) {
  let aiResult;
  let modelUsed = 'mock-ai';
  let tokenUsage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

  if (env.MOCK_AI) {
    aiResult = getMockGapAnalysis(reconciliation.reconciledItems, caseDoc);
  } else {
    const userPrompt = buildGapAnalysisUserPrompt({
      caseMeta: caseDoc,
      policy,
      reconciledItems: reconciliation.reconciledItems
    });
    const res = await callAiStructured({
      systemPrompt: GAP_ANALYSIS_SYSTEM_PROMPT,
      userContent: [{ type: 'text', text: userPrompt }],
      schema: gapAnalysisResponseSchema,
      maxTokens: 4096
    });
    aiResult = res.data;
    modelUsed = res.modelUsed;
    tokenUsage = res.tokenUsage;
  }

  const verdictMap = new Map(aiResult.items.map((i) => [i.itemId, i]));

  let recoverableConservative = 0;
  let recoverableOptimistic = 0;

  const lineItems = reconciliation.reconciledItems.map((item) => {
    const aiItem = verdictMap.get(item.itemId);
    const verdict =
      item.deductedAmount <= 0
        ? 'fully_settled'
        : aiItem?.verdict || (item.gapAmount > 0 ? 'questionable' : 'justified');

    const recoverableAmount = item.gapAmount > 0 ? item.gapAmount : item.deductedAmount;
    if (verdict === 'likely_wrongful') {
      recoverableConservative += recoverableAmount;
      recoverableOptimistic += recoverableAmount;
    } else if (verdict === 'questionable') {
      recoverableOptimistic += recoverableAmount;
    }

    return {
      ...item,
      verdict,
      policyClause: aiItem?.policyClause || '',
      pageRef: aiItem?.pageRef || '',
      reasoning: aiItem?.reasoning || '',
      confidence: aiItem?.confidence ?? 0.8
    };
  });

  // Apply co-pay factor to recoverable totals if policy has co-pay
  const copayFactor = 1 - Number(reconciliation.meta.copayPercent || 0) / 100;

  return {
    lineItems,
    totals: {
      billed: reconciliation.totals.billed,
      claimed: reconciliation.totals.claimed,
      settled: reconciliation.totals.settled,
      expectedPayable: reconciliation.totals.expectedPayable,
      recoverableConservative: round2(recoverableConservative * copayFactor),
      recoverableOptimistic: round2(recoverableOptimistic * copayFactor)
    },
    categoryBreakdown: reconciliation.categoryBreakdown,
    gapSummary: aiResult.overallSummary,
    confidence: aiResult.overallConfidence,
    nextSteps: aiResult.nextSteps,
    modelUsed,
    tokenUsage
  };
}

module.exports = { runGapAnalysis };
