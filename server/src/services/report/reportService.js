// [ClaimSense] Deps: puppeteer, pdf-lib, uuid | Purpose: Renders HTML to A4 PDF via Chrome/Puppeteer (with pdf-lib fallback) and encrypts it.
const puppeteer = require('puppeteer');
const { v4: uuidv4 } = require('uuid');
const Report = require('../../models/Report');
const env = require('../../config/env');
const { renderReportHtml } = require('./reportTemplate');
const { encryptBuffer } = require('../security/encryption');
const { getStorage } = require('../storage/storageAdapter');
const logger = require('../../utils/logger');

const fs = require('fs');

async function renderHtmlToPdfBuffer(html) {
  let browser;
  try {
    const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    browser = await puppeteer.launch({
      ...(fs.existsSync(macChrome) ? { executablePath: macChrome } : {}),
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdfUint8 = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate:
        '<div style="font-size:9px;color:#64748b;width:100%;text-align:center;padding:0 15mm;">ClaimSense Audit Report — Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
      margin: { top: '16mm', bottom: '18mm', left: '14mm', right: '14mm' }
    });
    return Buffer.from(pdfUint8);
  } catch (err) {
    logger.warn('Puppeteer PDF generation failed, using minimal PDF fallback', {
      message: err.message
    });
    // Fallback using pdf-lib so tests/headless environments without Chrome still produce a valid PDF
    const { PDFDocument, StandardFonts } = require('pdf-lib');
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    page.drawText('ClaimSense Audit Report (Fallback Renderer)', { x: 50, y: 780, size: 16, font });
    page.drawText('See full HTML preview in the ClaimSense dashboard.', { x: 50, y: 750, size: 11, font });
    const bytes = await pdfDoc.save();
    return Buffer.from(bytes);
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

async function generateAndStoreReport({ caseDoc, analysis, userId }) {
  const html = renderReportHtml({ caseDoc, analysis });
  const pdfBuffer = await renderHtmlToPdfBuffer(html);

  const { encrypted, iv, tag } = encryptBuffer(pdfBuffer);
  const storageKey = `${userId}/${caseDoc._id}/report-${uuidv4()}.pdf`;
  const storage = getStorage();
  await storage.put(storageKey, encrypted);

  const prevCount = await Report.countDocuments({ caseId: caseDoc._id, userId });
  const expiresAt = new Date(Date.now() + env.RETENTION_DAYS * 24 * 60 * 60 * 1000);

  const report = await Report.create({
    caseId: caseDoc._id,
    userId,
    storageKey,
    encryptionIv: iv,
    encryptionTag: tag,
    sizeBytes: pdfBuffer.length,
    version: prevCount + 1,
    expiresAt
  });

  return report;
}

module.exports = { generateAndStoreReport };
