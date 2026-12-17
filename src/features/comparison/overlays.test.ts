import { describe, it, expect } from 'vitest';
import { buildScenarioOverlays, rankProperties } from '@/features/comparison/overlays';
import { calculate, PALMETTO_RENEWAL, PALMETTO_UTILITIES, PALMETTO_TOTAL } from '@/features/calculation/calculator';
import { toCalculatorInput, type Scenario } from '@/features/scenarios/schema';

const baseline = { palmettoRenewalUsd: PALMETTO_RENEWAL, palmettoUtilitiesUsd: PALMETTO_UTILITIES, palmettoSqft: 700, palmettoLeaseEndDate: '2027-03-01' };

const scenario = (over: Partial<Scenario> = {}): Scenario => ({
  id: 'a',
  name: 'Ideal',
  propType: 'complex',
  leaseMonths: 12,
  moveInDate: '2027-03-01',
  paysDoubleRent: true, prorateEntryMonth: true,
  baseRentUsd: 1650,
  freeMonths: 1,
  addMonthlyFeesUsd: 160,
  appFeeUsd: 99,
  adminFeeUsd: 250,
  moveInFeesUsd: 373,
  physicalMoveUsd: 400,
  sqft: null,
  beds: 1,
  baths: 1,
  isReference: false,
  ...over,
});

describe('buildScenarioOverlays', () => {
  it('returns one overlay per scenario with savings over its own term', () => {
    const [overlay] = buildScenarioOverlays([scenario()], baseline, null);
    const result = calculate(toCalculatorInput({ ...scenario(), ...baseline }));
    expect(overlay.id).toBe('a');
    expect(overlay.name).toBe('Ideal');
    expect(overlay.leaseMonths).toBe(12);
    expect(overlay.savings).toHaveLength(13);
    expect(overlay.savings[0]).toBe(-Math.round(result.sunkCost));
    expect(overlay.savings[12]).toBe(Math.round(PALMETTO_TOTAL * 12) - Math.round(result.sunkCost + result.newAllIn * 12));
  });

  it('carries total cost over its own term for both options so the cost view can list them', () => {
    const [overlay] = buildScenarioOverlays([scenario({ leaseMonths: 16 })], baseline, null);
    const result = calculate(toCalculatorInput({ ...scenario({ leaseMonths: 16 }), ...baseline }));
    expect(overlay.stayTotalUsd).toBe(Math.round(PALMETTO_TOTAL * 16));
    expect(overlay.moveTotalUsd).toBe(Math.round(result.sunkCost + result.newAllIn * 16));
    expect(overlay.stayTotalUsd - overlay.moveTotalUsd).toBe(overlay.savings[16]);
  });

  it('carries the engine monthly net so pickers can rank by it', () => {
    const custom = { palmettoRenewalUsd: 2000, palmettoUtilitiesUsd: 200, palmettoSqft: 700, palmettoLeaseEndDate: '2027-03-01' };
    const [overlay] = buildScenarioOverlays([scenario({ leaseMonths: 16 })], custom, null);
    expect(overlay.netMonthlyUsd).toBe(calculate(toCalculatorInput({ ...scenario({ leaseMonths: 16 }), ...custom })).netMonthlyReal);
  });

  it('passes the reference flag through so pickers can group', () => {
    const overlays = buildScenarioOverlays([scenario({ id: 'p' }), scenario({ id: 'r', isReference: true })], baseline, null);
    expect(overlays.map((o) => [o.id, o.isReference])).toEqual([['p', false], ['r', true]]);
  });

  it('uses the current Palmetto baseline, not the default', () => {
    const custom = { palmettoRenewalUsd: 2000, palmettoUtilitiesUsd: 200, palmettoSqft: 700, palmettoLeaseEndDate: '2027-03-01' };
    const [overlay] = buildScenarioOverlays([scenario()], custom, null);
    const result = calculate(toCalculatorInput({ ...scenario(), ...custom }));
    expect(overlay.savings[12]).toBe(Math.round(2200 * 12) - Math.round(result.sunkCost + result.newAllIn * 12));
  });

  it('skips the active scenario because it is already the main line', () => {
    const list = [scenario({ id: 'a' }), scenario({ id: 'b', name: 'Límite' })];
    const overlays = buildScenarioOverlays(list, baseline, 'a');
    expect(overlays.map((o) => o.id)).toEqual(['b']);
  });

  it('keeps each scenario its own term', () => {
    const [overlay] = buildScenarioOverlays([scenario({ leaseMonths: 16 })], baseline, null);
    expect(overlay.leaseMonths).toBe(16);
    expect(overlay.savings).toHaveLength(17);
  });
});

describe('rankProperties', () => {
  const list = [
    scenario({ id: 'low', name: 'Low', baseRentUsd: 1900 }),
    scenario({ id: 'ref', name: 'Ideal', baseRentUsd: 1500, isReference: true }),
    scenario({ id: 'high', name: 'High', baseRentUsd: 1700 }),
  ];

  it('drops references: only real saved properties', () => {
    const ranked = rankProperties(buildScenarioOverlays(list, baseline, null));
    expect(ranked.map((o) => o.id)).not.toContain('ref');
  });

  it('orders best monthly net first', () => {
    const ranked = rankProperties(buildScenarioOverlays(list, baseline, null));
    expect(ranked.map((o) => o.id)).toEqual(['high', 'low']);
  });

  it('does not mutate its input', () => {
    const overlays = buildScenarioOverlays(list, baseline, null);
    const before = overlays.map((o) => o.id);
    rankProperties(overlays);
    expect(overlays.map((o) => o.id)).toEqual(before);
  });
});
