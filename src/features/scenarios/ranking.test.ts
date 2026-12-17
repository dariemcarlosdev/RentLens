import { describe, it, expect } from 'vitest';
import { rankScenarios, MIN_LEAD_USD } from '@/features/scenarios/ranking';
import { calculate, PALMETTO_RENEWAL, PALMETTO_UTILITIES } from '@/features/calculation/calculator';
import { toCalculatorInput, type Scenario } from './schema';

const baseline = { palmettoRenewalUsd: PALMETTO_RENEWAL, palmettoUtilitiesUsd: PALMETTO_UTILITIES, palmettoSqft: 700 };

const scenario = (id: string, baseRentUsd: number, over: Partial<Scenario> = {}): Scenario => ({
  id,
  name: id,
  propType: 'complex',
  leaseMonths: 12,
  moveInDate: '2027-03-01',
  baseRentUsd,
  freeMonths: 0,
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

describe('rankScenarios', () => {
  it('sorts properties by monthly net, best first', () => {
    const { properties } = rankScenarios([scenario('caro', 1900), scenario('barato', 1700), scenario('medio', 1800)], baseline);
    expect(properties.map((r) => r.scenario.id)).toEqual(['barato', 'medio', 'caro']);
  });

  it('uses the engine netMonthlyReal as the metric', () => {
    const s = scenario('a', 1750);
    const [row] = rankScenarios([s], baseline).properties;
    expect(row.net).toBe(calculate(toCalculatorInput({ ...s, ...baseline })).netMonthlyReal);
  });

  it('keeps references in their own group, outside the property ranking', () => {
    const { properties, references } = rankScenarios(
      [scenario('ideal', 1500, { isReference: true }), scenario('real', 1800), scenario('limite', 1700, { isReference: true })],
      baseline,
    );
    expect(properties.map((r) => r.scenario.id)).toEqual(['real']);
    expect(references.map((r) => r.scenario.id)).toEqual(['ideal', 'limite']);
  });

  it('keeps saved order on ties', () => {
    const { properties } = rankScenarios([scenario('b', 1800), scenario('a', 1800)], baseline);
    expect(properties.map((r) => r.scenario.id)).toEqual(['b', 'a']);
  });

  it('names no best with fewer than 2 properties', () => {
    expect(rankScenarios([scenario('solo', 1700)], baseline).best).toBeNull();
    expect(rankScenarios([scenario('solo', 1700), scenario('ref', 1500, { isReference: true })], baseline).best).toBeNull();
  });

  it('names the best with its lead over the runner-up', () => {
    const { best, properties } = rankScenarios([scenario('a', 1700), scenario('b', 1800)], baseline);
    expect(best?.scenario.id).toBe('a');
    expect(best?.lead).toBeCloseTo(properties[0].net - properties[1].net);
    expect(best!.lead).toBeGreaterThanOrEqual(MIN_LEAD_USD);
  });

  it('names no best when the lead is below the threshold', () => {
    // $1/mes rent gap on a 12m term moves the monthly net by about $1.
    expect(rankScenarios([scenario('a', 1800), scenario('b', 1801)], baseline).best).toBeNull();
  });

  it('returns empty groups for no scenarios', () => {
    expect(rankScenarios([], baseline)).toEqual({ properties: [], references: [], best: null });
  });
});
