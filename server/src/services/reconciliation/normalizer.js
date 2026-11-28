// [ClaimSense] Deps: none | Purpose: Maps bill line items into 8 standard categories and merges duplicate items across bills.
const CATEGORY_LABELS = {
  room_rent: 'Room Rent',
  icu: 'ICU Charges',
  medicines: 'Medicines & Pharmacy',
  consumables: 'Surgical Consumables',
  diagnostics: 'Diagnostics & Labs',
  doctor_fees: 'Doctor & Surgeon Fees',
  surgery_ot: 'Surgery & OT',
  other: 'Other Charges'
};

const KEYWORDS = [
  ['icu', ['icu', 'iccu', 'intensive care', 'ventilator']],
  ['room_rent', ['room', 'ward', 'bed', 'boarding', 'nursing']],
  ['surgery_ot', ['surgery', 'operation', 'ot ', 'theatre', 'laparoscopic', 'procedure', 'anaesthesia']],
  ['doctor_fees', ['surgeon', 'doctor', 'physician', 'consultation', 'anesthetist', 'visit']],
  ['medicines', ['medicine', 'pharmacy', 'drug', 'antibiotic', 'injection', 'iv ', 'tablet']],
  ['consumables', ['consumable', 'glove', 'syringe', 'dressing', 'kit', 'cotton', 'suture']],
  ['diagnostics', ['lab', 'blood', 'x-ray', 'xray', 'mri', 'ct ', 'usg', 'ultrasound', 'ecg', 'scan', 'pathology']]
];

function normalizeCategory(rawCategory, description = '') {
  if (rawCategory && CATEGORY_LABELS[rawCategory] && rawCategory !== 'other') {
    return rawCategory;
  }
  const lower = description.toLowerCase();
  for (const [cat, terms] of KEYWORDS) {
    if (terms.some((t) => lower.includes(t))) {
      return cat;
    }
  }
  return rawCategory && CATEGORY_LABELS[rawCategory] ? rawCategory : 'other';
}

/**
 * Merges duplicate bill line items (same normalized category + similar description)
 * and combines multiple bills into a unified list.
 */
function normalizeBillItems(billExtractions) {
  const mergedMap = new Map();

  billExtractions.forEach((bill, billIdx) => {
    const billRef = bill.invoiceNumber || `Bill #${billIdx + 1}`;
    for (const item of bill.lineItems || []) {
      const category = normalizeCategory(item.category, item.description);
      const key = `${category}::${item.description.trim().toLowerCase()}`;
      const totalAmount = Number(item.amount || 0) + Number(item.tax || 0);

      if (mergedMap.has(key)) {
        const existing = mergedMap.get(key);
        existing.billedAmount += totalAmount;
        existing.qty += Number(item.qty || 1);
        if (!existing.billRef.includes(billRef)) {
          existing.billRef = `${existing.billRef}, ${billRef}`;
        }
      } else {
        mergedMap.set(key, {
          itemId: `item-${mergedMap.size + 1}`,
          billRef,
          description: item.description.trim(),
          category,
          qty: Number(item.qty || 1),
          billedAmount: Math.round(totalAmount * 100) / 100
        });
      }
    }
  });

  return Array.from(mergedMap.values());
}

module.exports = { CATEGORY_LABELS, normalizeCategory, normalizeBillItems };
