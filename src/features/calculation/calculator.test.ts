import { describe, expect, it } from 'vitest';
import {
  ALLOWED_TERMS,
  DEFAULT_INPUT,
  PALMETTO_REFUND,
  PALMETTO_RENEWAL,
  PALMETTO_UTILITIES,
  PALMETTO_TOTAL,
  calculate,
  getOverlapDays,
  getPalmettoTotal,
  type CalculatorInput,
} from '@/features/calculation/calculator';

const build = (overrides: Partial<CalculatorInput> = {}): CalculatorInput => ({
  propType: 'complex',
  leaseMonths: 12,
  baseRentUsd: 2000,
  rawFreeMonths: 0,
  addMonthlyFeesUsd: 0,
  appFeeUsd: 0,
  adminFeeUsd: 0,
  moveInFeesUsd: 0,
  physicalMoveUsd: 0,
  moveInDate: '2027-03-01',
  paysDoubleRent: true,
  prorateEntryMonth: true,
  palmettoLeaseEndDate: '2027-03-01',
  palmettoTotalUsd: PALMETTO_TOTAL,
  palmettoRefundUsd: PALMETTO_REFUND,
  ...overrides,
});

describe('constants & defaults', () => {
  it('keeps the non-negotiable baseline values', () => {
    expect(PALMETTO_TOTAL).toBe(2096.61);
    expect(PALMETTO_REFUND).toBe(1700);
    expect(ALLOWED_TERMS).toEqual([12, 13, 14, 16]);
  });

  it('defaults to 12 months, $400 move, move-in on 2027-03-01', () => {
    expect(DEFAULT_INPUT.leaseMonths).toBe(12);
    expect(DEFAULT_INPUT.physicalMoveUsd).toBe(400);
    expect(DEFAULT_INPUT.moveInDate).toBe('2027-03-01');
  });
});

describe('monthly effective cost', () => {
  it('spreads free months proportionally over the lease', () => {
    const r = calculate(build({ rawFreeMonths: 1, addMonthlyFeesUsd: 50 }));
    expect(r.freeMonths).toBe(1);
    expect(r.effectiveBase).toBeCloseTo((2000 * 11) / 12, 6);
    expect(r.newAllIn).toBeCloseTo((2000 * 11) / 12 + 50, 6);
  });

  it('clamps negative free months to 0', () => {
    const r = calculate(build({ rawFreeMonths: -3 }));
    expect(r.freeMonths).toBe(0);
    expect(r.effectiveBase).toBe(2000);
  });

  it('clamps free months above the lease term to the lease term', () => {
    const r = calculate(build({ rawFreeMonths: 99, addMonthlyFeesUsd: 25 }));
    expect(r.freeMonths).toBe(12);
    expect(r.effectiveBase).toBe(0);
    expect(r.newAllIn).toBe(25);
  });

  it.each(ALLOWED_TERMS)('computes effective base for a %i-month term', (term) => {
    const r = calculate(build({ leaseMonths: term, rawFreeMonths: 2 }));
    expect(r.effectiveBase).toBeCloseTo((2000 * (term - 2)) / term, 6);
  });
});

describe('complex vs condo upfront / sunk split', () => {
  const fees = { appFeeUsd: 100, adminFeeUsd: 150, moveInFeesUsd: 500, physicalMoveUsd: 400 };

  it('complex: move-in fee is a refundable deposit, no last month', () => {
    const r = calculate(build({ propType: 'complex', ...fees }));
    expect(r.entryFees).toBe(250);
    expect(r.depositVal).toBe(500);
    expect(r.lastMonthVal).toBe(0);
    expect(r.moveInUpfront).toBe(2500);
    expect(r.sunkCost).toBe(650);
    expect(r.totalCashNeeded).toBe(3150);
    expect(r.netCashAfterRefund).toBe(3150 - PALMETTO_REFUND);
  });

  it('condo: move-in fee is non-refundable; deposit and last month = base rent', () => {
    const r = calculate(build({ propType: 'condo', ...fees }));
    expect(r.entryFees).toBe(750);
    expect(r.depositVal).toBe(2000);
    expect(r.lastMonthVal).toBe(2000);
    expect(r.moveInUpfront).toBe(6000);
    expect(r.sunkCost).toBe(1150);
    expect(r.totalCashNeeded).toBe(7150);
    expect(r.netCashAfterRefund).toBe(7150 - PALMETTO_REFUND);
  });

  it.each([0, 1200, 5000])('subtracts the configured refund (%i) from net cash only', (refund) => {
    const base = calculate(build({ ...fees }));
    const r = calculate(build({ ...fees, palmettoRefundUsd: refund }));
    expect(r.netCashAfterRefund).toBe(3150 - refund);
    expect(r.totalCashNeeded).toBe(base.totalCashNeeded);
    expect(r.netTerm).toBe(base.netTerm);
    expect(r.compensates).toBe(base.compensates);
  });

  it('defaults the refund to PALMETTO_REFUND', () => {
    expect(DEFAULT_INPUT.palmettoRefundUsd).toBe(PALMETTO_REFUND);
  });

  it('uses the full base rent (not the free-month-adjusted one) upfront', () => {
    const r = calculate(build({ rawFreeMonths: 2 }));
    expect(r.moveInUpfront).toBe(2000);
  });
});

describe('February overlap (moveInDate)', () => {
  it.each([
    ['2027-03-01', 0],
    ['2027-02-22', 7],
    ['2027-02-15', 14],
    ['2027-02-01', 28],
  ])('%s -> %i overlap days', (date, days) => {
    expect(getOverlapDays(date)).toBe(days);
  });

  it('counts every day up to the lease end (no 28-day cap) and never goes negative', () => {
    expect(getOverlapDays('2027-01-15')).toBe(45);
    expect(getOverlapDays('2026-12-26')).toBe(65);
    expect(getOverlapDays('2027-04-01')).toBe(0);
  });

  it('counts up to a custom lease end date', () => {
    expect(getOverlapDays('2027-01-01', '2027-02-01')).toBe(31);
    expect(getOverlapDays('2027-02-10', '2027-02-01')).toBe(0);
  });

  it('throws on a malformed date', () => {
    expect(() => getOverlapDays('not-a-date')).toThrow();
    expect(() => getOverlapDays('2027-02-30')).toThrow();
  });

  it('charges 0 overlap cost when moving in on 2027-03-01', () => {
    const r = calculate(build({ moveInDate: '2027-03-01' }));
    expect(r.overlapDays).toBe(0);
    expect(r.overlapCost).toBe(0);
  });

  it('prorates newAllIn over 28 days and rounds to whole dollars', () => {
    expect(calculate(build({ moveInDate: '2027-02-22' })).overlapCost).toBe(500);
    expect(calculate(build({ moveInDate: '2027-02-15' })).overlapCost).toBe(1000);
    const odd = calculate(build({ moveInDate: '2027-02-22', addMonthlyFeesUsd: 1 }));
    expect(odd.overlapCost).toBe(Math.round((2001 / 28) * 7));
  });

  it('adds overlap cost to sunk cost but not to monthlyDiff', () => {
    const base = calculate(build());
    const overlap = calculate(build({ moveInDate: '2027-02-15' }));
    expect(overlap.sunkCost - base.sunkCost).toBe(overlap.overlapCost);
    expect(overlap.monthlyDiff).toBe(base.monthlyDiff);
  });

  it('charges no overlap when paysDoubleRent is false (same-complex transfer)', () => {
    const r = calculate(build({ moveInDate: '2027-01-01', paysDoubleRent: false }));
    expect(r.overlapDays).toBe(0);
    expect(r.overlapCost).toBe(0);
    expect(r.sunkCost).toBe(calculate(build({ moveInDate: '2027-03-01' })).sunkCost);
  });

  it('defaults to charging overlap', () => {
    expect(DEFAULT_INPUT.paysDoubleRent).toBe(true);
    expect(calculate(build({ moveInDate: '2027-02-15' })).overlapDays).toBe(14);
  });
});

describe('net savings, break-even & verdict', () => {
  it('computes monthlyDiff, netTerm, netMonthlyReal and beMonth', () => {
    const r = calculate(build({ baseRentUsd: 1796, physicalMoveUsd: 600 }));
    expect(r.monthlyDiff).toBeCloseTo(PALMETTO_TOTAL - 1796, 6);
    expect(r.netTerm).toBeCloseTo(r.monthlyDiff * 12 - 600, 6);
    expect(r.netMonthlyReal).toBeCloseTo(r.netTerm / 12, 6);
    expect(r.beMonth).toBeCloseTo(600 / r.monthlyDiff, 6);
  });

  it.each(ALLOWED_TERMS)(
    'break-even threshold is leaseMonths / 2 for a %i-month term',
    (term) => {
      const atThreshold = calculate(
        build({ leaseMonths: term, baseRentUsd: 1896, physicalMoveUsd: 100 * term }),
      );
      expect(atThreshold.beMonth).toBeLessThanOrEqual(term / 2);
      expect(atThreshold.netMonthlyReal).toBeGreaterThanOrEqual(100);
      expect(atThreshold.compensates).toBe(true);

      const pastThreshold = calculate(
        build({ leaseMonths: term, baseRentUsd: 1896, physicalMoveUsd: 101 * term }),
      );
      expect(pastThreshold.beMonth).toBeGreaterThan(term / 2);
      expect(pastThreshold.compensates).toBe(false);
    },
  );

  it('fails when break-even is fine but real monthly gain is under $100', () => {
    const r = calculate(build({ baseRentUsd: 2000 }));
    expect(r.beMonth).toBe(0);
    expect(r.netMonthlyReal).toBeLessThan(100);
    expect(r.compensates).toBe(false);
  });

  it('fails when real monthly gain is fine but break-even is too late', () => {
    const r = calculate(build({ baseRentUsd: 1796, physicalMoveUsd: 180 * 12 }));
    expect(r.netMonthlyReal).toBeGreaterThanOrEqual(100);
    expect(r.beMonth).toBeGreaterThan(6);
    expect(r.compensates).toBe(false);
  });

  it('returns beMonth = Infinity and compensates = false when monthlyDiff is 0', () => {
    const r = calculate(build({ baseRentUsd: PALMETTO_TOTAL, leaseMonths: 12 }));
    expect(r.monthlyDiff).toBeCloseTo(0, 6);
    expect(r.beMonth).toBe(Infinity);
    expect(r.compensates).toBe(false);
  });

  it('returns beMonth = Infinity and compensates = false when monthlyDiff is negative', () => {
    const r = calculate(build({ baseRentUsd: 2500 }));
    expect(r.monthlyDiff).toBeLessThan(0);
    expect(r.beMonth).toBe(Infinity);
    expect(r.netMonthlyReal).toBeLessThan(0);
    expect(r.compensates).toBe(false);
  });
});

describe('editable Palmetto baseline', () => {
  it('renewal + utilities add up to the $2,097/mes baseline', () => {
    expect(PALMETTO_UTILITIES).toBe(160);
    expect(getPalmettoTotal(PALMETTO_RENEWAL, PALMETTO_UTILITIES)).toBe(PALMETTO_TOTAL);
    expect(getPalmettoTotal(1936.61, 160)).toBe(2096.61);
  });

  it('defaults the input baseline to PALMETTO_TOTAL', () => {
    expect(DEFAULT_INPUT.palmettoTotalUsd).toBe(PALMETTO_TOTAL);
  });

  it('uses the custom baseline for monthlyDiff', () => {
    const base = calculate(build({ baseRentUsd: 1800 }));
    const custom = calculate(build({ baseRentUsd: 1800, palmettoTotalUsd: PALMETTO_TOTAL + 100 }));
    expect(custom.monthlyDiff - base.monthlyDiff).toBeCloseTo(100, 6);
  });
});

describe('entry-month proration (prorateEntryMonth)', () => {
  const dec26 = '2026-12-26';

  it('old unit keeps billing: prorated entry bills from move-in to lease end', () => {
    expect(getOverlapDays(dec26, '2027-03-01', { paysDoubleRent: true, prorateEntryMonth: true })).toBe(65);
  });

  it('old unit keeps billing: without proration the new unit starts on the 1st of next month', () => {
    expect(getOverlapDays(dec26, '2027-03-01', { paysDoubleRent: true, prorateEntryMonth: false })).toBe(59);
  });

  it('same-complex transfer: only the prorated stub of the entry month is double (Dec 26-31 = 6d)', () => {
    expect(getOverlapDays(dec26, '2027-03-01', { paysDoubleRent: false, prorateEntryMonth: true })).toBe(6);
  });

  it('same-complex transfer without proration pays no double rent at all', () => {
    expect(getOverlapDays(dec26, '2027-03-01', { paysDoubleRent: false, prorateEntryMonth: false })).toBe(0);
  });

  it('moving in on the 1st is a full month, not a stub', () => {
    expect(getOverlapDays('2027-01-01', '2027-03-01', { paysDoubleRent: false, prorateEntryMonth: true })).toBe(0);
    expect(getOverlapDays('2027-01-01', '2027-03-01', { paysDoubleRent: true, prorateEntryMonth: false })).toBe(59);
  });

  it('stub never exceeds the days left until lease end', () => {
    expect(getOverlapDays('2027-02-15', '2027-02-20', { paysDoubleRent: false, prorateEntryMonth: true })).toBe(5);
  });

  it('feeds sunk cost through calculate: Dec 26 transfer prices only the 6-day stub', () => {
    const r = calculate(build({ moveInDate: dec26, paysDoubleRent: false, baseRentUsd: 2800 }));
    expect(r.overlapDays).toBe(6);
    expect(r.overlapCost).toBe(Math.round((2800 / 28) * 6));
  });

  it('defaults prorate on and lease end 2027-03-01', () => {
    expect(DEFAULT_INPUT.prorateEntryMonth).toBe(true);
    expect(DEFAULT_INPUT.palmettoLeaseEndDate).toBe('2027-03-01');
  });
});
