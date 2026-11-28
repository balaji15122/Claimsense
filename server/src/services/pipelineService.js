// [ClaimSense] Deps: mongoose | Purpose: Orchestrates the 5-step async analysis pipeline and pauses on needs_user_input.
const Case = require('../models/Case');
const Document = require('../models/Document');
const Analysis = require('../models/Analysis');
const { extractDocument } = require('./extraction/extractionService');
const { normalizeBillItems } = require('./reconciliation/normalizer');
const { reconcileClaim } = require('./reconciliation/calculator');
const { runGapAnalysis } = require('./gapAnalysis/gapAnalysisService');
const logger = require('../utils/logger');

async function updateCaseStatus(caseId, status, currentStepMessage = '', extra = {}) {
  await Case.updateOne({ _id: caseId }, { status, currentStepMessage, ...extra });
}

function mergeTokenUsage(usages) {
  return usages.reduce(
    (acc, u) => ({
      inputTokens: acc.inputTokens + (u?.inputTokens || 0),
      outputTokens: acc.outputTokens + (u?.outputTokens || 0),
      totalTokens: acc.totalTokens + (u?.totalTokens || 0)
    }),
    { inputTokens: 0, outputTokens: 0, totalTokens: 0 }
  );
}

/**
 * Executes the 5-step analysis pipeline asynchronously for a case.
 */
async function executeCasePipeline(caseId) {
  try {
    const caseDoc = await Case.findById(caseId);
    if (!caseDoc) return;

    const docs = await Document.find({ caseId });
    const bills = docs.filter((d) => d.type === 'bill');
    const policyDoc = docs.find((d) => d.type === 'policy');
    const settlementDoc = docs.find((d) => d.type === 'settlement');

    if (bills.length === 0 || !policyDoc || !settlementDoc) {
      await updateCaseStatus(
        caseId,
        'failed',
        'Missing required documents (at least 1 bill, 1 policy, and 1 settlement statement).'
      );
      return;
    }

    const tokenUsages = [];
    let modelUsed = 'mock-ai';
    const missingInputs = [];

    // Step 1: Extraction
    await updateCaseStatus(caseId, 'extracting', 'Extracting line items from medical bills and settlement...');
    const billExtractions = [];
    for (const bill of bills) {
      const res = await extractDocument(bill);
      bill.extractedJson = res.data;
      bill.ocrUsed = res.ocrUsed;
      bill.status = res.data.needs_user_input ? 'needs_input' : 'extracted';
      await bill.save();
      tokenUsages.push(res.tokenUsage);
      modelUsed = res.modelUsed;
      if (res.data.needs_user_input) {
        for (const mi of res.data.missing_inputs || []) {
          missingInputs.push({ ...mi, documentType: 'bill' });
        }
      }
      billExtractions.push(res.data);
    }

    const settlementRes = await extractDocument(settlementDoc);
    settlementDoc.extractedJson = settlementRes.data;
    settlementDoc.ocrUsed = settlementRes.ocrUsed;
    settlementDoc.status = settlementRes.data.needs_user_input ? 'needs_input' : 'extracted';
    await settlementDoc.save();
    tokenUsages.push(settlementRes.tokenUsage);
    if (settlementRes.data.needs_user_input) {
      for (const mi of settlementRes.data.missing_inputs || []) {
        missingInputs.push({ ...mi, documentType: 'settlement' });
      }
    }

    // Step 2: Understanding Policy
    await updateCaseStatus(caseId, 'understanding_policy', 'Parsing policy limits, clauses, and exclusions...');
    const policyRes = await extractDocument(policyDoc);
    policyDoc.extractedJson = policyRes.data;
    policyDoc.ocrUsed = policyRes.ocrUsed;
    policyDoc.status = policyRes.data.needs_user_input ? 'needs_input' : 'extracted';
    await policyDoc.save();
    tokenUsages.push(policyRes.tokenUsage);
    if (policyRes.data.needs_user_input) {
      for (const mi of policyRes.data.missing_inputs || []) {
        missingInputs.push({ ...mi, documentType: 'policy' });
      }
    }

    // Apply any userOverrides already provided
    const overrides = caseDoc.userOverrides || {};
    const unresolvedInputs = missingInputs.filter((mi) => overrides[mi.field] === undefined);

    if (unresolvedInputs.length > 0) {
      await updateCaseStatus(
        caseId,
        'needs_user_input',
        'Some details were unreadable. Please confirm the missing fields below.',
        { missingInputs: unresolvedInputs }
      );
      return;
    }

    // Merge overrides into extracted objects
    const policyData = { ...policyRes.data };
    if (overrides.sumInsured) policyData.sumInsured = Number(overrides.sumInsured);
    if (overrides.roomRentDailyCapAmount) {
      policyData.roomRentDailyCapAmount = Number(overrides.roomRentDailyCapAmount);
    }

    const firstBill = { ...billExtractions[0] };
    if (overrides.dailyRoomRate) firstBill.dailyRoomRate = Number(overrides.dailyRoomRate);

    // Step 3: Deterministic Reconciliation
    await updateCaseStatus(caseId, 'reconciling', 'Reconciling bills against policy math...');
    const normalizedBillItems = normalizeBillItems(billExtractions);
    const reconciliation = reconcileClaim({
      billItems: normalizedBillItems,
      billMeta: firstBill,
      policy: policyData,
      settlement: settlementRes.data
    });

    // Step 4: Gap Analysis
    await updateCaseStatus(caseId, 'finding_gaps', 'Analyzing deductions against policy clauses...');
    const gapResult = await runGapAnalysis({
      caseDoc,
      policy: policyData,
      reconciliation
    });
    tokenUsages.push(gapResult.tokenUsage);

    // Step 5: Save Analysis & Finalize
    await updateCaseStatus(caseId, 'building_report', 'Finalizing audit summary and next steps...');
    const totalTokens = mergeTokenUsage(tokenUsages);

    await Analysis.findOneAndUpdate(
      { caseId: caseDoc._id },
      {
        caseId: caseDoc._id,
        userId: caseDoc.userId,
        lineItems: gapResult.lineItems,
        totals: gapResult.totals,
        categoryBreakdown: gapResult.categoryBreakdown,
        gapSummary: gapResult.gapSummary,
        policySummary: {
          policyName: policyData.policyName,
          sumInsured: policyData.sumInsured,
          roomCap: reconciliation.meta.roomCap,
          copayPercent: policyData.copayPercent,
          riders: policyData.riders
        },
        reconciliationMeta: reconciliation.meta,
        nextSteps: gapResult.nextSteps,
        confidence: gapResult.confidence,
        modelUsed: gapResult.modelUsed || modelUsed,
        tokenUsage: totalTokens
      },
      { upsert: true, new: true }
    );

    logger.info('Case analysis completed', {
      caseId: caseId.toString(),
      tokenUsage: totalTokens
    });

    await updateCaseStatus(caseId, 'completed', 'Analysis complete.', { missingInputs: [] });
  } catch (err) {
    logger.error('Pipeline failed', { caseId: caseId.toString(), message: err.message });
    await updateCaseStatus(caseId, 'failed', 'Analysis failed', { errorMessage: err.message });
  }
}

module.exports = { executeCasePipeline };
