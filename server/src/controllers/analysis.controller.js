// [ClaimSense] Deps: none (orchestrates pipelineService) | Purpose: Triggers async analysis, handles missing-input resumption, and serves status/results.
const Document = require('../models/Document');
const Analysis = require('../models/Analysis');
const { executeCasePipeline } = require('../services/pipelineService');

async function startAnalysis(req, res, next) {
  try {
    const docs = await Document.find({ caseId: req.caseDoc._id, userId: req.user._id }).select('type');
    const types = new Set(docs.map((d) => d.type));

    if (!types.has('bill') || !types.has('policy') || !types.has('settlement')) {
      return res.status(400).json({
        error: 'Please upload at least one medical bill, one policy document, and one settlement letter before analyzing.'
      });
    }

    req.caseDoc.status = 'queued';
    req.caseDoc.currentStepMessage = 'Queued for analysis...';
    req.caseDoc.errorMessage = '';
    await req.caseDoc.save();

    // Run asynchronously in background; in test mode, await or let caller poll
    setImmediate(() => {
      executeCasePipeline(req.caseDoc._id);
    });

    res.status(202).json({
      caseId: req.caseDoc._id,
      status: 'queued',
      message: 'Analysis started'
    });
  } catch (err) {
    next(err);
  }
}

async function resolveMissingInputs(req, res, next) {
  try {
    const { overrides } = req.body;
    if (!overrides || typeof overrides !== 'object') {
      return res.status(400).json({ error: 'overrides object is required' });
    }

    req.caseDoc.userOverrides = { ...(req.caseDoc.userOverrides || {}), ...overrides };
    req.caseDoc.status = 'queued';
    req.caseDoc.currentStepMessage = 'Resuming analysis with your inputs...';
    await req.caseDoc.save();

    setImmediate(() => {
      executeCasePipeline(req.caseDoc._id);
    });

    res.status(202).json({ status: 'queued' });
  } catch (err) {
    next(err);
  }
}

async function getStatus(req, res) {
  res.json({
    caseId: req.caseDoc._id,
    status: req.caseDoc.status,
    currentStepMessage: req.caseDoc.currentStepMessage,
    errorMessage: req.caseDoc.errorMessage,
    missingInputs: req.caseDoc.missingInputs || []
  });
}

async function getAnalysis(req, res, next) {
  try {
    const analysis = await Analysis.findOne({
      caseId: req.caseDoc._id,
      userId: req.user._id
    }).lean();

    if (!analysis) {
      return res.status(404).json({ error: 'Analysis not available yet' });
    }

    res.json({ analysis, case: req.caseDoc });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  startAnalysis,
  resolveMissingInputs,
  getStatus,
  getAnalysis
};
