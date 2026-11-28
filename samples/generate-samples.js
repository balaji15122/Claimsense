// [ClaimSense] Deps: pdf-lib | Purpose: Generates synthetic sample medical bill, policy, and settlement PDFs for testing.
const fs = require('fs/promises');
const path = require('path');
const { PDFDocument, StandardFonts, rgb } = require('../server/node_modules/pdf-lib');

async function createSamplePdf(filename, title, lines) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  let y = 780;
  page.drawText(title, { x: 50, y, size: 16, font: fontBold, color: rgb(0.05, 0.45, 0.43) });
  y -= 28;

  for (const line of lines) {
    page.drawText(line, { x: 50, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
    y -= 18;
  }

  const bytes = await pdfDoc.save();
  await fs.writeFile(path.join(__dirname, filename), bytes);
}

async function main() {
  await createSamplePdf('sample-medical-bill.pdf', 'SYNTHETIC HOSPITAL FINAL BILL (DEMO)', [
    'Hospital: Apollo Specialty Hospital | Invoice: INV-2026-88412',
    'Patient: Rohan Sharma | Dates: 2026-01-10 to 2026-01-14 (4 days)',
    '----------------------------------------------------------------',
    '1. Single Private Room Charges (4 days @ 7,000): INR 28,000',
    '2. ICU Monitoring & Bed Charges (1 day): INR 15,000',
    '3. Laparoscopic Cholecystectomy OT & Surgery: INR 55,000',
    '4. Surgeon & Anesthetist Fees: INR 30,000',
    '5. In-patient Pharmacy & IV Antibiotics (MRP): INR 18,500',
    '6. Surgical Consumables, Gloves & Dressing Kit: INR 9,500',
    '7. Pre-op Blood Panel, USG Abdomen & ECG: INR 12,000',
    '----------------------------------------------------------------',
    'GRAND TOTAL: INR 1,68,000'
  ]);

  await createSamplePdf('sample-policy.pdf', 'SYNTHETIC HEALTH INSURANCE POLICY WORDING (DEMO)', [
    'Insurer: Star Health & Allied Insurance | Plan: Family Health Optima',
    'Sum Insured: INR 5,00,000 | Co-payment: 10% (age > 60)',
    '----------------------------------------------------------------',
    'Section 2.1(a) Room Rent (Page 4): Up to 1% of Sum Insured per day (INR 5,000).',
    'If higher room is opted, associated medical expenses (EXCLUDING medicines',
    'and consumables at MRP) shall be reduced proportionately.',
    'Section 2.1(b) ICU Charges (Page 4): Up to 2% of Sum Insured per day (INR 10,000).',
    'Section 3.4 Consumables Cover Rider (Page 9): Listed surgical consumables',
    'used during an approved surgical procedure are payable under this Rider.'
  ]);

  await createSamplePdf('sample-settlement.pdf', 'SYNTHETIC TPA CLAIM SETTLEMENT LETTER (DEMO)', [
    'Claim Reference: TPA-SET-2026-44109 | Date: 2026-01-24',
    'Total Claimed: INR 1,68,000 | Approved: INR 1,02,500 | Final Settled: INR 92,250',
    '----------------------------------------------------------------',
    '- Room Rent: Claimed 28,000 | Approved 20,000 (Capped at 5,000/day)',
    '- ICU Charges: Claimed 15,000 | Approved 10,000 (Capped at 10,000/day)',
    '- Surgery OT: Claimed 55,000 | Approved 35,000 (Proportionate deduction 36%)',
    '- Doctor Fees: Claimed 30,000 | Approved 19,500 (Proportionate deduction 35%)',
    '- Medicines: Claimed 18,500 | Approved 12,000 (Proportionate deduction)',
    '- Consumables: Claimed 9,500 | Approved 0 (Non-payable)',
    '- Diagnostics: Claimed 12,000 | Approved 6,000 (50% unapproved package)'
  ]);

  console.log('Generated synthetic sample PDFs in /samples');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
