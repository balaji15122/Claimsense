// [ClaimSense] Deps: jest | Purpose: Unit tests for proportionate deductions, MRP medicine carve-out, riders, and co-pay.
const { reconcileClaim, resolveRoomRentCap } = require('../../src/services/reconciliation/calculator');

describe('Deterministic Reconciliation Calculator', () => {
  test('resolves room rent cap from percent_sum_insured, fixed_per_day, and no_cap', () => {
    expect(
      resolveRoomRentCap({ roomRentLimitType: 'percent_sum_insured', roomRentLimitValue: 1, sumInsured: 500000 })
    ).toBe(5000);
    expect(
      resolveRoomRentCap({ roomRentLimitType: 'fixed_per_day', roomRentLimitValue: 4500 })
    ).toBe(4500);
    expect(resolveRoomRentCap({ roomRentLimitType: 'no_cap' })).toBe(Infinity);
  });

  test('applies proportionate deduction when room rate exceeds cap, excluding MRP medicines', () => {
    const result = reconcileClaim({
      billItems: [
        { itemId: '1', billRef: 'B1', description: 'Room Rent', category: 'room_rent', qty: 4, billedAmount: 40000 },
        { itemId: '2', billRef: 'B1', description: 'Surgery OT', category: 'surgery_ot', qty: 1, billedAmount: 50000 },
        { itemId: '3', billRef: 'B1', description: 'Pharmacy MRP Medicines', category: 'medicines', qty: 1, billedAmount: 20000 },
        { itemId: '4', billRef: 'B1', description: 'Surgical Consumables', category: 'consumables', qty: 1, billedAmount: 10000 }
      ],
      billMeta: { dailyRoomRate: 10000, roomDays: 4 },
      policy: {
        sumInsured: 500000,
        roomRentLimitType: 'fixed_per_day',
        roomRentDailyCapAmount: 5000,
        proportionateDeductionApplicable: true,
        copayPercent: 10,
        deductibleAmount: 0,
        riders: ['Consumables Cover Rider'],
        subLimits: []
      },
      settlement: {
        finalSettledAmount: 60000,
        items: [
          { description: 'Room Rent', category: 'room_rent', claimedAmount: 40000, approvedAmount: 20000 },
          { description: 'Surgery OT', category: 'surgery_ot', claimedAmount: 50000, approvedAmount: 20000 },
          { description: 'Pharmacy MRP Medicines', category: 'medicines', claimedAmount: 20000, approvedAmount: 10000 },
          { description: 'Surgical Consumables', category: 'consumables', claimedAmount: 10000, approvedAmount: 0 }
        ]
      }
    });

    // Proportionate ratio = 5000 / 10000 = 0.5
    expect(result.meta.proportionateRatio).toBe(0.5);

    const room = result.reconciledItems.find((i) => i.category === 'room_rent');
    expect(room.expectedPayable).toBe(20000);
    expect(room.gapAmount).toBe(0);

    const surgery = result.reconciledItems.find((i) => i.category === 'surgery_ot');
    expect(surgery.expectedPayable).toBe(25000);
    expect(surgery.gapAmount).toBe(5000);

    // MRP medicines should NOT be reduced proportionately
    const meds = result.reconciledItems.find((i) => i.category === 'medicines');
    expect(meds.expectedPayable).toBe(20000);
    expect(meds.gapAmount).toBe(10000);

    // Consumables covered by rider
    const cons = result.reconciledItems.find((i) => i.category === 'consumables');
    expect(cons.expectedPayable).toBe(10000);
    expect(cons.gapAmount).toBe(10000);

    // Total expected before co-pay = 20000 + 25000 + 20000 + 10000 = 75000; after 10% co-pay = 67500
    expect(result.totals.expectedPayable).toBe(67500);
  });

  test('handles policy deductible and ICU sub-limit edge case', () => {
    const result = reconcileClaim({
      billItems: [
        { itemId: '1', billRef: 'B1', description: 'ICU 2 days', category: 'icu', qty: 2, billedAmount: 30000 }
      ],
      billMeta: { dailyRoomRate: 4000, roomDays: 2 },
      policy: {
        sumInsured: 500000,
        roomRentLimitType: 'no_cap',
        icuLimitPerDay: 10000,
        copayPercent: 0,
        deductibleAmount: 5000,
        riders: [],
        subLimits: []
      },
      settlement: { finalSettledAmount: 15000, items: [] }
    });

    // ICU capped at 10000 * 2 = 20000; minus 5000 deductible = 15000
    expect(result.totals.expectedBeforeCopay).toBe(20000);
    expect(result.totals.expectedPayable).toBe(15000);
  });
});
