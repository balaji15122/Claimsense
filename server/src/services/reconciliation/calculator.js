// [ClaimSense] Deps: none (pure deterministic JS) | Purpose: Computes proportionate deductions, sub-limits, co-pay, and auditable math traces.
const { CATEGORY_LABELS, normalizeCategory } = require('./normalizer');

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

/**
 * Resolves the effective daily room rent cap from policy extraction.
 */
function resolveRoomRentCap(policy) {
  if (policy.roomRentLimitType === 'no_cap') return Infinity;
  if (policy.roomRentDailyCapAmount > 0) return policy.roomRentDailyCapAmount;
  if (policy.roomRentLimitType === 'fixed_per_day' && policy.roomRentLimitValue > 0) {
    return policy.roomRentLimitValue;
  }
  if (
    policy.roomRentLimitType === 'percent_sum_insured' &&
    policy.roomRentLimitValue > 0 &&
    policy.sumInsured > 0
  ) {
    return (policy.sumInsured * policy.roomRentLimitValue) / 100;
  }
  return Infinity;
}

/**
 * Matches a normalized bill item to a settlement line item by description or category.
 */
function matchSettlementItem(billItem, settlementItems, usedIndices) {
  const descLower = billItem.description.toLowerCase();
  // 1. Exact or substring match
  let idx = settlementItems.findIndex(
    (s, i) =>
      !usedIndices.has(i) &&
      (s.description.toLowerCase() === descLower ||
        s.description.toLowerCase().includes(descLower.slice(0, 18)) ||
        descLower.includes(s.description.toLowerCase().slice(0, 18)))
  );
  // 2. Category match fallback
  if (idx === -1) {
    idx = settlementItems.findIndex(
      (s, i) => !usedIndices.has(i) && normalizeCategory(s.category, s.description) === billItem.category
    );
  }
  if (idx !== -1) {
    usedIndices.add(idx);
    return settlementItems[idx];
  }
  return null;
}

/**
 * Deterministic financial reconciliation engine.
 * Calculates expected payable amounts, proportionate deductions, sub-limits,
 * co-pay, and deductibles in plain JS so every number is 100% auditable.
 */
function reconcileClaim({ billItems, billMeta, policy, settlement }) {
  const roomCap = resolveRoomRentCap(policy);
  const actualRoomRate = Number(billMeta?.dailyRoomRate || 0);
  const roomDays = Number(billMeta?.roomDays || 0);

  let proportionateRatio = 1;
  if (
    policy.proportionateDeductionApplicable !== false &&
    Number.isFinite(roomCap) &&
    actualRoomRate > roomCap &&
    actualRoomRate > 0
  ) {
    proportionateRatio = Math.min(1, roomCap / actualRoomRate);
  }

  const hasConsumablesRider = (policy.riders || []).some((r) =>
    r.toLowerCase().includes('consumable')
  );

  const subLimitMap = new Map();
  for (const sl of policy.subLimits || []) {
    subLimitMap.set(sl.category, sl.capAmount);
  }
  if (policy.icuLimitPerDay > 0 && !subLimitMap.has('icu')) {
    subLimitMap.set('icu', policy.icuLimitPerDay);
  }

  const settlementItems = settlement?.items || [];
  const usedSettlementIndices = new Set();

  let totalBilled = 0;
  let totalClaimed = 0;
  let totalSettledBeforeCopay = 0;
  let totalExpectedBeforeCopay = 0;

  const reconciledItems = billItems.map((item) => {
    const matched = matchSettlementItem(item, settlementItems, usedSettlementIndices);
    const claimedAmount = matched ? Number(matched.claimedAmount || item.billedAmount) : item.billedAmount;
    const settledAmount = matched ? Number(matched.approvedAmount || 0) : 0;
    const insurerReason = matched ? matched.statedReason || '' : 'Not itemized in settlement';

    let expectedPayable = item.billedAmount;
    let formula = 'billedAmount (100% eligible)';
    let notes = '';

    if (item.category === 'room_rent') {
      if (Number.isFinite(roomCap) && actualRoomRate > roomCap && roomDays > 0) {
        expectedPayable = Math.min(item.billedAmount, roomCap * roomDays);
        formula = `min(billedAmount, roomCap * roomDays) = min(${item.billedAmount}, ${roomCap} * ${roomDays})`;
        notes = `Daily room rate (${actualRoomRate}) exceeds policy cap (${roomCap}).`;
      } else if (Number.isFinite(roomCap) && proportionateRatio < 1) {
        expectedPayable = item.billedAmount * proportionateRatio;
        formula = `billedAmount * (${roomCap} / ${actualRoomRate})`;
      }
    } else if (item.category === 'icu') {
      const icuCap = subLimitMap.get('icu');
      if (icuCap && icuCap > 0) {
        // Assume 1 day if qty not > 1, or cap per qty
        const units = item.qty > 0 ? item.qty : 1;
        expectedPayable = Math.min(item.billedAmount, icuCap * units);
        formula = `min(billedAmount, icuCap * units) = min(${item.billedAmount}, ${icuCap} * ${units})`;
      }
    } else if (item.category === 'medicines') {
      // Standard IRDAI / policy rule: MRP medicines are NOT subject to proportionate deduction
      expectedPayable = item.billedAmount;
      formula = 'billedAmount (MRP medicines excluded from proportionate deduction)';
    } else if (item.category === 'consumables') {
      if (hasConsumablesRider) {
        expectedPayable = item.billedAmount;
        formula = 'billedAmount (Covered under Consumables Rider)';
      } else {
        expectedPayable = 0;
        formula = '0 (Non-payable consumables without rider)';
      }
    } else {
      // surgery_ot, doctor_fees, diagnostics, other: proportionate deduction if applicable
      if (proportionateRatio < 1) {
        expectedPayable = item.billedAmount * proportionateRatio;
        formula = `billedAmount * proportionateRatio (${item.billedAmount} * ${round2(proportionateRatio)})`;
        notes = `Proportionate ratio ${round2(proportionateRatio * 100)}% based on room cap ${roomCap} / actual ${actualRoomRate}.`;
      }
      const catSubLimit = subLimitMap.get(item.category);
      if (catSubLimit && catSubLimit > 0 && expectedPayable > catSubLimit) {
        expectedPayable = catSubLimit;
        formula += ` capped at sub-limit ${catSubLimit}`;
      }
    }

    expectedPayable = round2(expectedPayable);
    const deductedAmount = round2(Math.max(0, claimedAmount - settledAmount));
    const gapAmount = round2(Math.max(0, expectedPayable - settledAmount));

    totalBilled += item.billedAmount;
    totalClaimed += claimedAmount;
    totalSettledBeforeCopay += settledAmount;
    totalExpectedBeforeCopay += expectedPayable;

    return {
      itemId: item.itemId,
      billRef: item.billRef,
      description: item.description,
      category: item.category,
      billedAmount: round2(item.billedAmount),
      claimedAmount: round2(claimedAmount),
      settledAmount: round2(settledAmount),
      expectedPayable,
      deductedAmount,
      gapAmount,
      insurerReason,
      calculationTrace: {
        formula,
        inputs: {
          billedAmount: item.billedAmount,
          roomCap: Number.isFinite(roomCap) ? roomCap : null,
          actualRoomRate,
          proportionateRatio: round2(proportionateRatio),
          hasConsumablesRider
        },
        notes
      }
    };
  });

  // Apply policy-level deductible & co-pay
  const deductible = Number(policy.deductibleAmount || 0);
  const copayPercent = Number(policy.copayPercent || 0);

  const afterDeductibleExpected = Math.max(0, totalExpectedBeforeCopay - deductible);
  const expectedNetPayable = round2(afterDeductibleExpected * (1 - copayPercent / 100));

  const finalSettled =
    settlement?.finalSettledAmount > 0
      ? round2(settlement.finalSettledAmount)
      : round2(Math.max(0, totalSettledBeforeCopay - deductible) * (1 - copayPercent / 100));

  // Category breakdown for charts
  const catAgg = new Map();
  for (const item of reconciledItems) {
    if (!catAgg.has(item.category)) {
      catAgg.set(item.category, {
        category: item.category,
        label: CATEGORY_LABELS[item.category] || item.category,
        billed: 0,
        settled: 0,
        gap: 0
      });
    }
    const entry = catAgg.get(item.category);
    entry.billed = round2(entry.billed + item.billedAmount);
    entry.settled = round2(entry.settled + item.settledAmount);
    entry.gap = round2(entry.gap + item.gapAmount);
  }

  return {
    reconciledItems,
    categoryBreakdown: Array.from(catAgg.values()),
    totals: {
      billed: round2(totalBilled),
      claimed: round2(totalClaimed),
      settled: finalSettled,
      settledBeforeCopay: round2(totalSettledBeforeCopay),
      expectedPayable: expectedNetPayable,
      expectedBeforeCopay: round2(totalExpectedBeforeCopay)
    },
    meta: {
      roomCap: Number.isFinite(roomCap) ? roomCap : null,
      actualRoomRate,
      proportionateRatio: round2(proportionateRatio),
      copayPercent,
      deductible,
      hasConsumablesRider
    }
  };
}

module.exports = { reconcileClaim, resolveRoomRentCap };
