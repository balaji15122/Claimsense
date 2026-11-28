// [ClaimSense] Deps: puppeteer, pdf-lib | Purpose: Generates A4 PDF reports, serves HTML previews, and streams signed PDF downloads.
const Analysis = require('../models/Analysis');
const Report = require('../models/Report');
const { generateAndStoreReport } = require('../services/report/reportService');
const { renderReportHtml } = require('../services/report/reportTemplate');
const { decryptBuffer } = require('../services/security/encryption');
const { getStorage } = require('../services/storage/storageAdapter');
const { signDownloadToken, verifyDownloadToken } = require('../services/security/signedUrl');

async function generateReport(req, res, next) {
  try {
    const analysis = await Analysis.findOne({
      caseId: req.caseDoc._id,
      userId: req.user._id
    }).lean();

    if (!analysis) {
      return res.status(400).json({ error: 'Run claim analysis before generating a report' });
    }

    const report = await generateAndStoreReport({
      caseDoc: req.caseDoc,
      analysis,
      userId: req.user._id
    });

    const { token, expires } = signDownloadToken({
      resourceId: report._id.toString(),
      userId: req.user._id.toString(),
      ttlSeconds: 300
    });

    res.status(201).json({
      report: {
        id: report._id,
        version: report.version,
        sizeBytes: report.sizeBytes,
        createdAt: report.createdAt
      },
      downloadUrl: `/api/cases/${req.caseDoc._id}/report/download?reportId=${report._id}&token=${token}&expires=${expires}`
    });
  } catch (err) {
    next(err);
  }
}

async function previewReportHtml(req, res, next) {
  try {
    const analysis = await Analysis.findOne({
      caseId: req.caseDoc._id,
      userId: req.user._id
    }).lean();

    if (!analysis) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    const html = renderReportHtml({ caseDoc: req.caseDoc, analysis });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    next(err);
  }
}

async function downloadReport(req, res, next) {
  try {
    const { reportId, token, expires } = req.query;
    const report = reportId
      ? await Report.findOne({ _id: reportId, caseId: req.caseDoc._id, userId: req.user._id })
      : await Report.findOne({ caseId: req.caseDoc._id, userId: req.user._id }).sort({ version: -1 });

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    if (token && expires) {
      const valid = verifyDownloadToken({
        resourceId: report._id.toString(),
        userId: req.user._id.toString(),
        expires,
        token
      });
      if (!valid) {
        return res.status(403).json({ error: 'Invalid or expired download link' });
      }
    }

    const storage = getStorage();
    const encrypted = await storage.get(report.storageKey);
    const plainPdf = decryptBuffer(encrypted, report.encryptionIv, report.encryptionTag);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ClaimSense-${req.caseDoc.caseCode}-v${report.version}.pdf"`
    );
    res.setHeader('Cache-Control', 'no-store');
    res.send(plainPdf);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  generateReport,
  previewReportHtml,
  downloadReport
};
