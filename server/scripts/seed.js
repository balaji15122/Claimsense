// [ClaimSense] Deps: mongoose, bcryptjs | Purpose: Seeds a demo user (demo@claimsense.local) and a completed synthetic claim case.
const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Case = require('../src/models/Case');
const Analysis = require('../src/models/Analysis');
const { getMockBillExtraction, getMockPolicyExtraction, getMockSettlementExtraction } = require('../src/services/ai/mockResponses');
const { normalizeBillItems } = require('../src/services/reconciliation/normalizer');
const { reconcileClaim } = require('../src/services/reconciliation/calculator');
const { runGapAnalysis } = require('../src/services/gapAnalysis/gapAnalysisService');

async function seed() {
  await connectDB();

  let user = await User.findOne({ email: 'demo@claimsense.local' });
  if (!user) {
    user = await User.create({
      name: 'Demo Policyholder',
      email: 'demo@claimsense.local',
      passwordHash: await bcrypt.hash('DemoPass123!', 12)
    });
  }

  const existingCase = await Case.findOne({ userId: user._id, caseCode: 'CS-2026-DEMO01' });
  if (!existingCase) {
    const caseDoc = await Case.create({
      userId: user._id,
      caseCode: 'CS-2026-DEMO01',
      patientName: 'Rohan Sharma (Synthetic)',
      insurer: 'Star Health & Allied Insurance',
      policyNumber: 'SH-POL-2026-0091',
      claimNumber: 'CLM-2026-44109',
      hospital: 'Apollo Specialty Hospital',
      admissionDate: new Date('2026-01-10'),
      dischargeDate: new Date('2026-01-14'),
      currency: 'INR',
      consentGivenAt: new Date(),
      status: 'completed',
      currentStepMessage: 'Analysis complete.',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    });

    const bill = getMockBillExtraction();
    const policy = getMockPolicyExtraction();
    const settlement = getMockSettlementExtraction();

    const normalized = normalizeBillItems([bill]);
    const reconciliation = reconcileClaim({
      billItems: normalized,
      billMeta: bill,
      policy,
      settlement
    });
    const gapResult = await runGapAnalysis({ caseDoc, policy, reconciliation });

    await Analysis.create({
      caseId: caseDoc._id,
      userId: user._id,
      lineItems: gapResult.lineItems,
      totals: gapResult.totals,
      categoryBreakdown: gapResult.categoryBreakdown,
      gapSummary: gapResult.gapSummary,
      policySummary: {
        policyName: policy.policyName,
        sumInsured: policy.sumInsured,
        roomCap: reconciliation.meta.roomCap,
        copayPercent: policy.copayPercent,
        riders: policy.riders
      },
      reconciliationMeta: reconciliation.meta,
      nextSteps: gapResult.nextSteps,
      confidence: gapResult.confidence,
      modelUsed: 'seed-mock-ai',
      tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 }
    });
  }

  console.log('Seed complete! Demo login: demo@claimsense.local / DemoPass123!');
  await disconnectDB();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
