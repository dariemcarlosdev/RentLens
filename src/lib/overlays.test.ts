import { describe, it, expect } from 'vitest';
import { buildScenarioOverlays } from './overlays';
import { calculate, PALMETTO_RENEWAL, PALMETTO_UTILITIES, PALMETTO_TOTAL } from './calculator';
import { toCalculatorInput, type Scenario } from './schemas';

const baseline = { palmettoRenewalUsd: PALMETTO_RENEWAL, palmettoUtilitiesUsd: PALMETTO_UTILITIES, palmettoSqft: 700 };

const scenario = (over: Partial<Scenario> = {}): Scenario => ({
  id: 'a',
  name: 'Ideal',
  propType: 'complex',
  leaseMonths: 12,
  moveInDate: '2027-03-01',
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

  it('carries the engine monthly net so pickers can rank by it', () => {
    const custom = { palmettoRenewalUsd: 2000, palmettoUtilitiesUsd: 200, palmettoSqft: 700 };
    const [overlay] = buildScenarioOverlays([scenario({ leaseMonths: 16 })], custom, null);
    expect(overlay.netMonthlyUsd).toBe(calculate(toCalculatorInput({ ...scenario({ leaseMonths: 16 }), ...custom })).netMonthlyReal);
  });

  it('passes the reference flag through so pickers can group', () => {
    const overlays = buildScenarioOverlays([scenario({ id: 'p' }), scenario({ id: 'r', isReference: true })], baseline, null);
    expect(overlays.map((o) => [o.id, o.isReference])).toEqual([['p', false], ['r', true]]);
  });

  it('uses the current Palmetto baseline, not the default', () => {
    const custom = { palmettoRenewalUsd: 2000, palmettoUtilitiesUsd: 200, palmettoSqft: 700 };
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
