// [ClaimSense] Deps: none | Purpose: Realistic synthetic AI responses used when MOCK_AI=true (no API key needed).
function getMockBillExtraction() {
  return {
    needs_user_input: false,
    missing_inputs: [],
    hospitalName: 'Apollo Specialty Hospital',
    billDate: '2026-01-14',
    invoiceNumber: 'INV-2026-88412',
    roomCategory: 'Single Private AC Room',
    roomDays: 4,
    dailyRoomRate: 7000,
    lineItems: [
      {
        description: 'Single Private Room Charges (4 days @ 7,000)',
        category: 'room_rent',
        qty: 4,
        unitPrice: 7000,
        amount: 28000,
        tax: 0
      },
      {
        description: 'ICU Monitoring & Bed Charges (1 day)',
        category: 'icu',
        qty: 1,
        unitPrice: 15000,
        amount: 15000,
        tax: 0
      },
      {
        description: 'Laparoscopic Cholecystectomy OT & Surgery Package',
        category: 'surgery_ot',
        qty: 1,
        unitPrice: 55000,
        amount: 55000,
        tax: 0
      },
      {
        description: 'Surgeon & Anesthetist Professional Fees',
        category: 'doctor_fees',
        qty: 1,
        unitPrice: 30000,
        amount: 30000,
        tax: 0
      },
      {
        description: 'In-patient Pharmacy & IV Antibiotics',
        category: 'medicines',
        qty: 1,
        unitPrice: 18500,
        amount: 18500,
        tax: 0
      },
      {
        description: 'Surgical Consumables, Gloves & Dressing Kit',
        category: 'consumables',
        qty: 1,
        unitPrice: 9500,
        amount: 9500,
        tax: 0
      },
      {
        description: 'Pre-op Blood Panel, USG Abdomen & ECG',
        category: 'diagnostics',
        qty: 1,
        unitPrice: 12000,
        amount: 12000,
        tax: 0
      }
    ],
    subtotal: 168000,
    taxTotal: 0,
    grandTotal: 168000
  };
}

function getMockPolicyExtraction() {
  return {
    needs_user_input: false,
    missing_inputs: [],
    insurerName: 'Star Health & Allied Insurance',
    policyName: 'Family Health Optima Plan',
    sumInsured: 500000,
    roomRentLimitType: 'percent_sum_insured',
    roomRentLimitValue: 1,
    roomRentDailyCapAmount: 5000,
    proportionateDeductionApplicable: true,
    icuLimitPerDay: 10000,
    copayPercent: 10,
    deductibleAmount: 0,
    subLimits: [
      {
        category: 'icu',
        description: 'ICU charges capped at 2% of Sum Insured per day (INR 10,000/day)',
        capAmount: 10000,
        clauseRef: 'Section 2.1(b)',
        pageNumber: '4',
        pageRef: 'Page 4'
      }
    ],
    waitingPeriods: ['30-day initial waiting period', '24-month specific illness waiting period'],
    exclusions: ['Cosmetic procedures', 'Non-medical administrative charges'],
    nonPayableItems: ['Admission kit', 'Toiletries', 'Gloves (unless part of OT package)'],
    preHospitalizationDays: 60,
    postHospitalizationDays: 90,
    riders: ['Consumables Cover Rider (Non-medical items covered up to 5% of SI)'],
    networkHospitalRules: 'Cashless available at network hospitals; 10% co-pay applies for age > 60.',
    clauses: [
      {
        clauseId: 'Section 2.1(a)',
        title: 'Room Rent & Proportionate Deduction',
        exactText:
          'Room, Boarding and Nursing Expenses as provided by the Hospital/Nursing Home up to 1% of the Sum Insured per day. If the insured opts for a room category higher than eligible, associated medical expenses (excluding medicines and consumables at MRP) shall be reduced proportionately.',
        pageNumber: '4'
      },
      {
        clauseId: 'Section 2.1(b)',
        title: 'ICU Charges',
        exactText:
          'Intensive Care Unit (ICU) / Intensive Cardiac Care Unit (ICCU) expenses up to 2% of Sum Insured per day.',
        pageNumber: '4'
      },
      {
        clauseId: 'Section 3.4',
        title: 'Consumables Cover Rider',
        exactText:
          'Notwithstanding Exclusion 4.12, listed surgical consumables used during an approved surgical procedure are payable under the opted Consumables Cover Rider.',
        pageNumber: '9'
      },
      {
        clauseId: 'Section 5.2',
        title: 'Co-payment',
        exactText:
          'A mandatory co-payment of 10% shall apply on all admissible claim amounts for insured persons aged 61 years and above at entry.',
        pageNumber: '12'
      }
    ]
  };
}

function getMockSettlementExtraction() {
  return {
    needs_user_input: false,
    missing_inputs: [],
    referenceNumber: 'TPA-SET-2026-44109',
    settlementDate: '2026-01-24',
    totalClaimed: 168000,
    totalApproved: 102500,
    tdsAdjustment: 0,
    finalSettledAmount: 92250,
    items: [
      {
        description: 'Single Private Room Charges (4 days @ 7,000)',
        category: 'room_rent',
        claimedAmount: 28000,
        approvedAmount: 20000,
        deductedAmount: 8000,
        statedReason: 'Room rent capped at 1% of Sum Insured (INR 5,000/day)'
      },
      {
        description: 'ICU Monitoring & Bed Charges (1 day)',
        category: 'icu',
        claimedAmount: 15000,
        approvedAmount: 10000,
        deductedAmount: 5000,
        statedReason: 'ICU capped at INR 10,000/day'
      },
      {
        description: 'Laparoscopic Cholecystectomy OT & Surgery Package',
        category: 'surgery_ot',
        claimedAmount: 55000,
        approvedAmount: 35000,
        deductedAmount: 20000,
        statedReason: 'Proportionate deduction applied (36% reduction) due to higher room category'
      },
      {
        description: 'Surgeon & Anesthetist Professional Fees',
        category: 'doctor_fees',
        claimedAmount: 30000,
        approvedAmount: 19500,
        deductedAmount: 10500,
        statedReason: 'Proportionate deduction applied (35% reduction)'
      },
      {
        description: 'In-patient Pharmacy & IV Antibiotics',
        category: 'medicines',
        claimedAmount: 18500,
        approvedAmount: 12000,
        deductedAmount: 6500,
        statedReason: 'Proportionate deduction applied on pharmacy bill'
      },
      {
        description: 'Surgical Consumables, Gloves & Dressing Kit',
        category: 'consumables',
        claimedAmount: 9500,
        approvedAmount: 0,
        deductedAmount: 9500,
        statedReason: 'Non-payable items excluded under standard policy terms'
      },
      {
        description: 'Pre-op Blood Panel, USG Abdomen & ECG',
        category: 'diagnostics',
        claimedAmount: 12000,
        approvedAmount: 6000,
        deductedAmount: 6000,
        statedReason: '50% deducted as unapproved pre-op package'
      }
    ]
  };
}

function getMockGapAnalysis(reconciledItems, caseMeta) {
  const items = reconciledItems.map((item) => {
    if (item.category === 'room_rent' || item.category === 'icu') {
      return {
        itemId: item.itemId,
        verdict: 'justified',
        policyClause:
          item.category === 'room_rent'
            ? 'Section 2.1(a) — Room Rent capped at 1% of Sum Insured (INR 5,000/day)'
            : 'Section 2.1(b) — ICU charges capped at 2% of Sum Insured (INR 10,000/day)',
        pageRef: 'Page 4',
        reasoning:
          'The policy explicitly caps daily room/ICU tariff. The deduction matches the stated policy sub-limit.',
        confidence: 0.94
      };
    }

    if (item.category === 'medicines') {
      return {
        itemId: item.itemId,
        verdict: 'likely_wrongful',
        policyClause:
          'Section 2.1(a) — "associated medical expenses (excluding medicines and consumables at MRP) shall be reduced proportionately"',
        pageRef: 'Page 4',
        reasoning:
          'The insurer applied a proportionate deduction to in-patient medicines billed at MRP, which are explicitly carved out from proportionate deduction in Section 2.1(a).',
        confidence: 0.92
      };
    }

    if (item.category === 'consumables') {
      return {
        itemId: item.itemId,
        verdict: 'likely_wrongful',
        policyClause:
          'Section 3.4 — "listed surgical consumables used during an approved surgical procedure are payable under the opted Consumables Cover Rider"',
        pageRef: 'Page 9',
        reasoning:
          'The policy includes an active Consumables Cover Rider (Section 3.4) that overrides standard non-payable exclusions for surgical consumables.',
        confidence: 0.9
      };
    }

    if (item.category === 'diagnostics') {
      return {
        itemId: item.itemId,
        verdict: 'questionable',
        policyClause: 'Section 2.1(a) & Pre-Hospitalization Coverage (60 days)',
        pageRef: 'Page 4',
        reasoning:
          'The insurer deducted 50% without citing a specific sub-limit. Only a 28.57% proportionate reduction (5,000/7,000) could arguably apply, making the excess deduction questionable.',
        confidence: 0.78
      };
    }

    // surgery_ot or doctor_fees: insurer deducted ~35-36% instead of 28.57% (5000/7000)
    return {
      itemId: item.itemId,
      verdict: 'questionable',
      policyClause: 'Section 2.1(a) — Proportionate Deduction Ratio (5,000 / 7,000 = 71.43% payable)',
      pageRef: 'Page 4',
      reasoning:
        'While proportionate deduction applies, the insurer deducted ~35–36% instead of the exact mathematical ratio of 28.57% (1 - 5,000/7,000), resulting in an over-deduction.',
      confidence: 0.85
    };
  });

  return {
    items,
    overallSummary:
      'Analysis identified wrongful deductions on MRP medicines (excluded from proportionate deduction under Section 2.1(a)) and surgical consumables (covered under Section 3.4 Consumables Rider), plus over-deductions on proportionate ratios for surgery, doctor fees, and diagnostics.',
    overallConfidence: 0.88,
    nextSteps: {
      grievanceLetterDraft: `To,\nThe Grievance Redressal Officer,\n${caseMeta?.insurer || 'Insurance Company'}\n\nSubject: Reconsideration of Claim No. ${caseMeta?.claimNumber || 'N/A'} (Policy No. ${caseMeta?.policyNumber || 'N/A'})\n\nDear Sir/Madam,\n\nI am writing to request a review of the settlement for Claim No. ${caseMeta?.claimNumber || 'N/A'} for patient ${caseMeta?.patientName || 'Insured'}. While I acknowledge the room rent and ICU sub-limits under Section 2.1(a)–(b), the following deductions are inconsistent with the policy terms:\n1. Proportionate deduction was erroneously applied to in-patient medicines at MRP, which Section 2.1(a) (Page 4) explicitly excludes from proportionate reduction.\n2. Surgical consumables were disallowed despite an active Consumables Cover Rider under Section 3.4 (Page 9).\n3. Proportionate reductions on OT, doctor fees, and diagnostics exceeded the mathematical ratio of 28.57% (INR 5,000 / INR 7,000).\n\nKindly re-process the claim and release the balance payable amount within 15 days.\n\nSincerely,\n${caseMeta?.patientName || 'Policyholder'}`,
      escalationPath: [
        '1. Submit written representation to the Insurer / TPA Claims Grievance Cell with highlighted policy clauses.',
        '2. If unresolved within 15 days, escalate to the Insurer Principal Grievance Redressal Officer (GRO) and log on IRDAI Bima Bharosa portal.',
        '3. If still unresolved after 30 days (or upon rejection), file a formal complaint with the Insurance Ombudsman in your jurisdiction.'
      ],
      requiredDocuments: [
        'Copy of this ClaimSense Gap Analysis Report',
        'Itemized hospital final bill & pharmacy breakup showing MRP',
        'Policy schedule & wording (Pages 4, 9, and 12)',
        'Original TPA settlement letter / deduction sheet'
      ],
      timelines: [
        'Insurer GRO acknowledgment: Within 3 business days',
        'Insurer final resolution SLA: 15 days from grievance receipt',
        'Insurance Ombudsman filing window: Within 1 year of final rejection or 30 days of no response'
      ]
    }
  };
}

module.exports = {
  getMockBillExtraction,
  getMockPolicyExtraction,
  getMockSettlementExtraction,
  getMockGapAnalysis
};
