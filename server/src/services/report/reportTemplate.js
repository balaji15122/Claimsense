// [ClaimSense] Deps: none | Purpose: Builds the A4 HTML dossier with cover, TOC, SVG chart, tables, citations, and grievance letter.
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtCurrency(amount, currency = 'INR') {
  const num = Number(amount) || 0;
  const symbol = currency === 'USD' ? '$' : '₹';
  return `${symbol}${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function buildCategorySvgChart(categoryBreakdown = [], currency = 'INR') {
  if (!categoryBreakdown.length) return '';
  const maxVal = Math.max(
    1,
    ...categoryBreakdown.map((c) => Math.max(c.billed, c.settled + c.gap))
  );
  const width = 680;
  const barHeight = 14;
  const rowHeight = 46;
  const height = categoryBreakdown.length * rowHeight + 36;
  const labelW = 145;
  const chartW = width - labelW - 90;

  const rows = categoryBreakdown
    .map((c, idx) => {
      const y = 24 + idx * rowHeight;
      const billedW = Math.round((c.billed / maxVal) * chartW);
      const settledW = Math.round((c.settled / maxVal) * chartW);
      const gapW = Math.round((c.gap / maxVal) * chartW);
      return `
        <text x="0" y="${y + 12}" font-size="11" fill="#1e293b" font-weight="600">${esc(c.label)}</text>
        <rect x="${labelW}" y="${y}" width="${billedW}" height="${barHeight}" rx="3" fill="#cbd5e1" />
        <rect x="${labelW}" y="${y + 16}" width="${settledW}" height="${barHeight}" rx="3" fill="#0d9488" />
        <rect x="${labelW + settledW}" y="${y + 16}" width="${gapW}" height="${barHeight}" rx="3" fill="#e11d48" />
        <text x="${labelW + Math.max(billedW, settledW + gapW) + 8}" y="${y + 11}" font-size="10" fill="#475569">
          Billed: ${esc(fmtCurrency(c.billed, currency))} | Gap: ${esc(fmtCurrency(c.gap, currency))}
        </text>
      `;
    })
    .join('');

  return `
    <svg width="100%" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" style="font-family: Inter, Arial, sans-serif;">
      <g>
        <rect x="${labelW}" y="4" width="10" height="10" fill="#cbd5e1" rx="2"/>
        <text x="${labelW + 14}" y="13" font-size="10" fill="#475569">Billed</text>
        <rect x="${labelW + 65}" y="4" width="10" height="10" fill="#0d9488" rx="2"/>
        <text x="${labelW + 79}" y="13" font-size="10" fill="#475569">Settled</text>
        <rect x="${labelW + 135}" y="4" width="10" height="10" fill="#e11d48" rx="2"/>
        <text x="${labelW + 149}" y="13" font-size="10" fill="#475569">Potential Gap</text>
      </g>
      ${rows}
    </svg>
  `;
}

function renderReportHtml({ caseDoc, analysis }) {
  const currency = caseDoc.currency || 'INR';
  const generatedDate = new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const flaggedItems = (analysis.lineItems || []).filter(
    (i) => i.verdict === 'likely_wrongful' || i.verdict === 'questionable'
  );
  const justifiedItems = (analysis.lineItems || []).filter(
    (i) => i.verdict === 'justified' || i.verdict === 'fully_settled'
  );

  const verdictBadge = (v) => {
    const map = {
      likely_wrongful: 'background:#ffe4e6;color:#be123c;',
      questionable: 'background:#fef3c7;color:#b45309;',
      justified: 'background:#e0f2fe;color:#0369a1;',
      fully_settled: 'background:#dcfce7;color:#15803d;'
    };
    return `<span style="padding:2px 7px;border-radius:999px;font-size:10px;font-weight:700;${map[v] || ''}">${esc(v.replace('_', ' ').toUpperCase())}</span>`;
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>ClaimSense Audit Report - ${esc(caseDoc.caseCode)}</title>
<style>
  @page { size: A4; margin: 18mm 15mm; }
  body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; font-size: 11px; line-height: 1.5; margin: 0; }
  .page-break { page-break-before: always; }
  .cover { padding: 32px; border: 2px solid #0f766e; border-radius: 12px; background: linear-gradient(135deg, #f0fdfa 0%, #eff6ff 100%); }
  .brand { font-size: 22px; font-weight: 800; color: #0f766e; letter-spacing: -0.5px; }
  .subtitle { font-size: 13px; color: #475569; margin-top: 4px; }
  h1 { font-size: 24px; color: #0f172a; margin: 22px 0 10px; }
  h2 { font-size: 15px; color: #0f766e; border-bottom: 1.5px solid #ccfbf1; padding-bottom: 4px; margin: 20px 0 10px; }
  h3 { font-size: 12.5px; color: #1e293b; margin: 12px 0 6px; }
  .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 18px; background: #fff; padding: 14px; border-radius: 8px; border: 1px solid #cbd5e1; }
  .meta-label { font-size: 9.5px; text-transform: uppercase; color: #64748b; font-weight: 700; }
  .meta-val { font-size: 12px; font-weight: 600; color: #0f172a; }
  .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0; }
  .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; }
  .kpi-highlight { background: #f0fdfa; border-color: #0d9488; }
  .kpi-title { font-size: 9.5px; color: #64748b; font-weight: 600; text-transform: uppercase; }
  .kpi-num { font-size: 15px; font-weight: 800; color: #0f172a; margin-top: 3px; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 16px; font-size: 10px; }
  th, td { border: 1px solid #e2e8f0; padding: 6px 7px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; color: #334155; font-weight: 700; }
  .num { text-align: right; white-space: nowrap; }
  .card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; background: #fff; page-break-inside: avoid; }
  .quote { background: #f8fafc; border-left: 3px solid #0d9488; padding: 6px 10px; margin: 6px 0; font-style: italic; color: #334155; }
  .letter { background: #f8fafc; border: 1px solid #cbd5e1; padding: 14px; border-radius: 8px; white-space: pre-wrap; font-family: Georgia, serif; font-size: 10.5px; }
  .disclaimer { background: #fffbeb; border: 1px solid #fde68a; padding: 10px 12px; border-radius: 8px; font-size: 10px; color: #78350f; margin-top: 16px; }
  .toc li { margin: 4px 0; }
</style>
</head>
<body>
  <!-- 1. COVER PAGE -->
  <div class="cover">
    <div class="brand">ClaimSense</div>
    <div class="subtitle">AI Insurance Claim Gap &amp; Settlement Audit Report</div>
    <h1>Claim Audit &amp; Recovery Dossier</h1>
    <div class="meta-grid">
      <div><div class="meta-label">Case ID</div><div class="meta-val">${esc(caseDoc.caseCode)}</div></div>
      <div><div class="meta-label">Date Generated</div><div class="meta-val">${esc(generatedDate)}</div></div>
      <div><div class="meta-label">Patient Name</div><div class="meta-val">${esc(caseDoc.patientName)}</div></div>
      <div><div class="meta-label">Insurer / TPA</div><div class="meta-val">${esc(caseDoc.insurer)}</div></div>
      <div><div class="meta-label">Policy Number</div><div class="meta-val">${esc(caseDoc.policyNumber)}</div></div>
      <div><div class="meta-label">Claim Number</div><div class="meta-val">${esc(caseDoc.claimNumber)}</div></div>
      <div><div class="meta-label">Hospital</div><div class="meta-val">${esc(caseDoc.hospital)}</div></div>
      <div><div class="meta-label">Hospitalization Dates</div><div class="meta-val">${new Date(caseDoc.admissionDate).toLocaleDateString()} – ${new Date(caseDoc.dischargeDate).toLocaleDateString()}</div></div>
    </div>
  </div>

  <h2>Table of Contents</h2>
  <ol class="toc">
    <li>Executive Summary &amp; Headline Recoverable Amount</li>
    <li>Financial Overview &amp; Category Breakdown Chart</li>
    <li>Full Line-Item Reconciliation Table</li>
    <li>Flagged Deductions &amp; Policy Clause Citations</li>
    <li>Items Assessed as Justified (Transparency Log)</li>
    <li>Recommended Actions, Draft Grievance Letter &amp; Escalation Path</li>
    <li>Methodology, Assumptions &amp; Legal Disclaimer</li>
  </ol>

  <!-- 2. EXECUTIVE SUMMARY -->
  <div class="page-break"></div>
  <h2>1. Executive Summary</h2>
  <div class="kpi-row">
    <div class="kpi"><div class="kpi-title">Total Billed</div><div class="kpi-num">${esc(fmtCurrency(analysis.totals.billed, currency))}</div></div>
    <div class="kpi"><div class="kpi-title">Total Settled</div><div class="kpi-num">${esc(fmtCurrency(analysis.totals.settled, currency))}</div></div>
    <div class="kpi kpi-highlight"><div class="kpi-title">Recoverable (Conservative)</div><div class="kpi-num" style="color:#0f766e;">${esc(fmtCurrency(analysis.totals.recoverableConservative, currency))}</div></div>
    <div class="kpi kpi-highlight"><div class="kpi-title">Recoverable (Optimistic)</div><div class="kpi-num" style="color:#0369a1;">${esc(fmtCurrency(analysis.totals.recoverableOptimistic, currency))}</div></div>
  </div>
  <p><strong>Key Findings:</strong> ${esc(analysis.gapSummary)}</p>
  <p><strong>Overall Audit Confidence:</strong> ${Math.round((analysis.confidence || 0.85) * 100)}%</p>

  <!-- 3. FINANCIAL OVERVIEW -->
  <h2>2. Financial Overview &amp; Category Chart</h2>
  ${buildCategorySvgChart(analysis.categoryBreakdown, currency)}
  <table>
    <thead>
      <tr><th>Category</th><th class="num">Billed</th><th class="num">Settled</th><th class="num">Potential Gap</th></tr>
    </thead>
    <tbody>
      ${(analysis.categoryBreakdown || [])
        .map(
          (c) => `<tr>
            <td>${esc(c.label)}</td>
            <td class="num">${esc(fmtCurrency(c.billed, currency))}</td>
            <td class="num">${esc(fmtCurrency(c.settled, currency))}</td>
            <td class="num">${esc(fmtCurrency(c.gap, currency))}</td>
          </tr>`
        )
        .join('')}
    </tbody>
  </table>

  <!-- 4. FULL RECONCILIATION TABLE -->
  <h2>3. Line-Item Reconciliation</h2>
  <table>
    <thead>
      <tr>
        <th>Bill Item</th>
        <th>Category</th>
        <th class="num">Billed</th>
        <th class="num">Settled</th>
        <th class="num">Expected</th>
        <th class="num">Gap</th>
        <th>Verdict</th>
      </tr>
    </thead>
    <tbody>
      ${(analysis.lineItems || [])
        .map(
          (i) => `<tr>
            <td>${esc(i.description)}<br/><span style="color:#64748b;font-size:9px;">Ref: ${esc(i.billRef)}</span></td>
            <td>${esc(i.category)}</td>
            <td class="num">${esc(fmtCurrency(i.billedAmount, currency))}</td>
            <td class="num">${esc(fmtCurrency(i.settledAmount, currency))}</td>
            <td class="num">${esc(fmtCurrency(i.expectedPayable, currency))}</td>
            <td class="num">${esc(fmtCurrency(i.gapAmount, currency))}</td>
            <td>${verdictBadge(i.verdict)}</td>
          </tr>`
        )
        .join('')}
    </tbody>
  </table>

  <!-- 5. FLAGGED ITEMS -->
  <div class="page-break"></div>
  <h2>4. Flagged Items (Questionable &amp; Likely Wrongful)</h2>
  ${
    flaggedItems.length === 0
      ? '<p>No questionable or wrongful deductions were flagged.</p>'
      : flaggedItems
          .map(
            (i) => `<div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${esc(i.description)} (${esc(i.billRef)})</strong>
                ${verdictBadge(i.verdict)}
              </div>
              <p style="margin:6px 0;"><strong>Insurer Stated Reason:</strong> ${esc(i.insurerReason || 'Not specified')} | <strong>Gap:</strong> ${esc(fmtCurrency(i.gapAmount, currency))} | <strong>Confidence:</strong> ${Math.round((i.confidence || 0.8) * 100)}%</p>
              <div class="quote"><strong>Policy Clause (${esc(i.pageRef || 'Policy')}):</strong> ${esc(i.policyClause || 'N/A')}</div>
              <p style="margin:6px 0 0;"><strong>Assessment:</strong> ${esc(i.reasoning)}</p>
              <p style="margin:4px 0 0;font-size:9.5px;color:#475569;"><strong>Calculation:</strong> ${esc(i.calculationTrace?.formula || '')}</p>
            </div>`
          )
          .join('')
  }

  <!-- 6. JUSTIFIED ITEMS -->
  <h2>5. Items Assessed as Justified / Fully Settled</h2>
  ${
    justifiedItems.length === 0
      ? '<p>None.</p>'
      : `<table>
          <thead><tr><th>Item</th><th class="num">Deducted</th><th>Policy Basis</th><th>Assessment</th></tr></thead>
          <tbody>
            ${justifiedItems
              .map(
                (i) => `<tr>
                  <td>${esc(i.description)}</td>
                  <td class="num">${esc(fmtCurrency(i.deductedAmount, currency))}</td>
                  <td>${esc(i.policyClause)} (${esc(i.pageRef)})</td>
                  <td>${esc(i.reasoning)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
  }

  <!-- 7. RECOMMENDED ACTIONS -->
  <div class="page-break"></div>
  <h2>6. Recommended Actions &amp; Draft Grievance Letter</h2>
  <h3>Draft Grievance Letter to Insurer</h3>
  <div class="letter">${esc(analysis.nextSteps?.grievanceLetterDraft || '')}</div>

  <h3>Escalation Path</h3>
  <ul>${(analysis.nextSteps?.escalationPath || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>

  <h3>Required Documents Checklist</h3>
  <ul>${(analysis.nextSteps?.requiredDocuments || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>

  <h3>Expected Timelines</h3>
  <ul>${(analysis.nextSteps?.timelines || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>

  <!-- 8 & 9. METHODOLOGY & DISCLAIMER -->
  <h2>7. Methodology, Assumptions &amp; Disclaimer</h2>
  <p>
    ClaimSense separates document interpretation from financial arithmetic. All policy limits,
    room-rent proportionate deduction ratios (${esc(String(Math.round((analysis.reconciliationMeta?.proportionateRatio || 1) * 100)))}%),
    sub-limits, and co-payments (${esc(String(analysis.reconciliationMeta?.copayPercent || 0))}%)
    are computed deterministically. Policy clauses are cited verbatim from the uploaded policy wording.
  </p>
  <div class="disclaimer">
    <strong>Disclaimer:</strong> This report is an AI-assisted audit generated by ClaimSense for
    informational purposes only. It does not constitute legal, medical, or financial advice.
    Final claim admissibility decisions rest with the insurer, TPA, or Insurance Ombudsman.
    Please verify all figures and policy citations with a qualified professional before formal submission.
  </div>
</body>
</html>`;
}

module.exports = { renderReportHtml };
