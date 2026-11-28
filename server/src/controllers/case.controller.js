// [ClaimSense] Deps: zod, crypto | Purpose: Handles Case CRUD and cascading deletion of documents, analyses, and reports.
const { z } = require('zod');
const crypto = require('crypto');
const Case = require('../models/Case');
const Document = require('../models/Document');
const Analysis = require('../models/Analysis');
const Report = require('../models/Report');
const env = require('../config/env');

const createCaseSchema = z
  .object({
    patientName: z.string().trim().min(1).max(150),
    insurer: z.string().trim().min(1).max(150),
    policyNumber: z.string().trim().min(1).max(100),
    claimNumber: z.string().trim().min(1).max(100),
    hospital: z.string().trim().min(1).max(200),
    admissionDate: z.coerce.date(),
    dischargeDate: z.coerce.date(),
    currency: z.enum(['INR', 'USD']).optional().default('INR'),
    consentGiven: z.boolean().optional()
  })
  .refine((d) => d.dischargeDate >= d.admissionDate, {
    message: 'Discharge date must be on or after admission date',
    path: ['dischargeDate']
  });

const updateCaseSchema = z.object({
  patientName: z.string().trim().min(1).max(150).optional(),
  insurer: z.string().trim().min(1).max(150).optional(),
  policyNumber: z.string().trim().min(1).max(100).optional(),
  claimNumber: z.string().trim().min(1).max(100).optional(),
  hospital: z.string().trim().min(1).max(200).optional(),
  admissionDate: z.coerce.date().optional(),
  dischargeDate: z.coerce.date().optional(),
  currency: z.enum(['INR', 'USD']).optional(),
  consentGiven: z.boolean().optional()
});

function computeExpiresAt() {
  return new Date(Date.now() + env.RETENTION_DAYS * 24 * 60 * 60 * 1000);
}

function generateCaseCode() {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CS-${new Date().getFullYear()}-${rand}`;
}

async function listCases(req, res, next) {
  try {
    const cases = await Case.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
    const caseIds = cases.map((c) => c._id);
    const [analyses, docs] = await Promise.all([
      Analysis.find({ caseId: { $in: caseIds } })
        .select('caseId totals confidence')
        .lean(),
      Document.find({ caseId: { $in: caseIds } })
        .select('caseId type')
        .lean()
    ]);

    const analysisMap = new Map(analyses.map((a) => [a.caseId.toString(), a]));
    const docCounts = {};
    for (const d of docs) {
      const k = d.caseId.toString();
      docCounts[k] = (docCounts[k] || 0) + 1;
    }

    const enriched = cases.map((c) => {
      const id = c._id.toString();
      const analysis = analysisMap.get(id);
      return {
        ...c,
        documentCount: docCounts[id] || 0,
        summaryTotals: analysis?.totals || null,
        confidence: analysis?.confidence ?? null
      };
    });

    res.json({ cases: enriched });
  } catch (err) {
    next(err);
  }
}

async function createCase(req, res, next) {
  try {
    const { consentGiven, ...fields } = req.body;
    const caseDoc = await Case.create({
      ...fields,
      userId: req.user._id,
      caseCode: generateCaseCode(),
      consentGivenAt: consentGiven ? new Date() : null,
      expiresAt: computeExpiresAt()
    });
    res.status(201).json({ case: caseDoc });
  } catch (err) {
    next(err);
  }
}

async function getCase(req, res, next) {
  try {
    const [documents, analysis, latestReport] = await Promise.all([
      Document.find({ caseId: req.caseDoc._id, userId: req.user._id })
        .select('-extractedJson')
        .sort({ createdAt: 1 })
        .lean(),
      Analysis.findOne({ caseId: req.caseDoc._id, userId: req.user._id }).lean(),
      Report.findOne({ caseId: req.caseDoc._id, userId: req.user._id })
        .sort({ version: -1 })
        .lean()
    ]);

    res.json({
      case: req.caseDoc,
      documents,
      hasAnalysis: Boolean(analysis),
      latestReport: latestReport
        ? { id: latestReport._id, version: latestReport.version, createdAt: latestReport.createdAt }
        : null
    });
  } catch (err) {
    next(err);
  }
}

async function updateCase(req, res, next) {
  try {
    const { consentGiven, ...updates } = req.body;
    Object.assign(req.caseDoc, updates);
    if (consentGiven === true && !req.caseDoc.consentGivenAt) {
      req.caseDoc.consentGivenAt = new Date();
    }
    await req.caseDoc.save();
    res.json({ case: req.caseDoc });
  } catch (err) {
    next(err);
  }
}

async function deleteCase(req, res, next) {
  try {
    const caseId = req.caseDoc._id;
    const userId = req.user._id;
    const [docs, reports] = await Promise.all([
      Document.find({ caseId, userId }).lean(),
      Report.find({ caseId, userId }).lean()
    ]);

    // Storage cleanup will be wired if storageAdapter exists
    try {
      const { getStorage } = require('../services/storage/storageAdapter');
      const storage = getStorage();
      await Promise.all([
        ...docs.map((d) => storage.remove(d.storageKey).catch(() => {})),
        ...reports.map((r) => storage.remove(r.storageKey).catch(() => {}))
      ]);
    } catch (_) {
      // Storage adapter not yet initialized in Milestone A
    }

    await Promise.all([
      Document.deleteMany({ caseId, userId }),
      Analysis.deleteMany({ caseId, userId }),
      Report.deleteMany({ caseId, userId }),
      Case.deleteOne({ _id: caseId, userId })
    ]);

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createCaseSchema,
  updateCaseSchema,
  listCases,
  createCase,
  getCase,
  updateCase,
  deleteCase
};
