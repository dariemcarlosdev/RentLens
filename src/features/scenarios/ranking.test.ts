import { describe, it, expect } from 'vitest';
import { rankScenarios, getWinnerState, MIN_LEAD_USD, type RankedScenario, type Ranking } from '@/features/scenarios/ranking';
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

  it('exposes whether each row compensates and its break-even month', () => {
    const s = scenario('a', 1700);
    const [row] = rankScenarios([s], baseline).properties;
    const result = calculate(toCalculatorInput({ ...s, ...baseline }));
    expect(row.compensates).toBe(result.compensates);
    expect(row.beMonth).toBe(result.beMonth);
  });
});

describe('getWinnerState', () => {
  const row = (id: string, net: number, compensates: boolean): RankedScenario => ({
    scenario: scenario(id, 1800),
    net,
    tier: compensates ? 'yes' : 'no',
    compensates,
    beMonth: compensates ? 3 : 9,
  });
  const ranking = (...properties: RankedScenario[]): Ranking => ({ properties, references: [], best: null });

  it('is hidden with fewer than two properties', () => {
    expect(getWinnerState(ranking(), null)).toEqual({ kind: 'hidden' });
    expect(getWinnerState(ranking(row('solo', 200, true)), null)).toEqual({ kind: 'hidden' });
  });

  it('reports "other" when the winner is not the active scenario', () => {
    const state = getWinnerState(ranking(row('a', 200, true), row('b', 120, true)), 'b');
    expect(state.kind).toBe('other');
    expect(state.kind === 'other' && state.winner.scenario.id).toBe('a');
  });

  it('reports "other" for an unsaved draft (no active id)', () => {
    expect(getWinnerState(ranking(row('a', 200, true), row('b', 120, true)), null).kind).toBe('other');
  });

  it('reports "active" when the winner is the active scenario', () => {
    expect(getWinnerState(ranking(row('a', 200, true), row('b', 120, true)), 'a').kind).toBe('active');
  });

  it('picks the best property that compensates, even if a higher-net one does not', () => {
    const state = getWinnerState(ranking(row('fast-net', 200, false), row('pays', 130, true), row('also', 110, true)), null);
    expect(state.kind === 'other' && state.winner.scenario.id).toBe('pays');
  });

  it('reports a tie when the top two compensating properties are within the threshold', () => {
    const state = getWinnerState(ranking(row('a', 150, true), row('b', 150 - (MIN_LEAD_USD - 1), true)), 'a');
    expect(state.kind === 'tie' && state.leaders.map((r) => r.scenario.id)).toEqual(['a', 'b']);
  });

  it('is not a tie when a lower property does not compensate', () => {
    expect(getWinnerState(ranking(row('a', 150, true), row('b', 149, false)), null).kind).toBe('other');
  });

  it('reports "none" with the highest-net property when nothing compensates', () => {
    const state = getWinnerState(ranking(row('a', 40, false), row('b', -20, false)), 'b');
    expect(state.kind === 'none' && state.closest.scenario.id).toBe('a');
  });
});
