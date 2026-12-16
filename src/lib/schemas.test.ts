import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SCENARIOS,
  DEFAULT_STATE,
  scenarioSchema,
  stateSchema,
  toCalculatorInput,
} from './schemas';
import { calculate } from './calculator';

const validState = {
  propType: 'complex' as const,
  leaseMonths: 12,
  moveInDate: '2027-03-01',
  baseRentUsd: 1715,
  freeMonths: 0,
  addMonthlyFeesUsd: 160,
  appFeeUsd: 99,
  adminFeeUsd: 250,
  moveInFeesUsd: 373,
  physicalMoveUsd: 400,
};
const validScenario = { ...validState, id: 'limite_1715', name: 'Límite' };

describe('stateSchema', () => {
  it('accepts a valid state', () => {
    expect(stateSchema.safeParse(validState).success).toBe(true);
  });

  it.each([12, 13, 14, 16])('accepts term %i', (leaseMonths) => {
    expect(stateSchema.safeParse({ ...validState, leaseMonths }).success).toBe(true);
  });

  it.each([11, 15, 24, 0, 12.5])('rejects term %s', (leaseMonths) => {
    expect(stateSchema.safeParse({ ...validState, leaseMonths }).success).toBe(false);
  });

  it('rejects unknown propType', () => {
    expect(stateSchema.safeParse({ ...validState, propType: 'house' }).success).toBe(false);
  });

  it.each(['2027-02-01', '2027-02-22', '2027-03-01'])('accepts moveInDate %s', (moveInDate) => {
    expect(stateSchema.safeParse({ ...validState, moveInDate }).success).toBe(true);
  });

  it.each(['2027-01-31', '2027-03-02', '2027-02-30', 'tomorrow', ''])(
    'rejects moveInDate %j',
    (moveInDate) => {
      expect(stateSchema.safeParse({ ...validState, moveInDate }).success).toBe(false);
    },
  );

  it.each(['baseRentUsd', 'addMonthlyFeesUsd', 'appFeeUsd', 'adminFeeUsd', 'moveInFeesUsd', 'physicalMoveUsd', 'freeMonths'])(
    'rejects negative %s',
    (field) => {
      expect(stateSchema.safeParse({ ...validState, [field]: -1 }).success).toBe(false);
    },
  );

  it('rejects NaN, Infinity and strings as money', () => {
    expect(stateSchema.safeParse({ ...validState, baseRentUsd: NaN }).success).toBe(false);
    expect(stateSchema.safeParse({ ...validState, baseRentUsd: Infinity }).success).toBe(false);
    expect(stateSchema.safeParse({ ...validState, baseRentUsd: '1715' }).success).toBe(false);
  });

  it('rejects absurdly large money', () => {
    expect(stateSchema.safeParse({ ...validState, baseRentUsd: 1e9 }).success).toBe(false);
  });

  it('accepts half-month free offers', () => {
    expect(stateSchema.safeParse({ ...validState, freeMonths: 1.5 }).success).toBe(true);
  });

  it('rejects missing fields', () => {
    const { baseRentUsd: _omit, ...rest } = validState;
    void _omit;
    expect(stateSchema.safeParse(rest).success).toBe(false);
  });
});

describe('scenarioSchema', () => {
  it('accepts valid scenario', () => {
    expect(scenarioSchema.safeParse(validScenario).success).toBe(true);
  });

  it('requires non-empty id and name', () => {
    expect(scenarioSchema.safeParse({ ...validScenario, id: '' }).success).toBe(false);
    expect(scenarioSchema.safeParse({ ...validScenario, name: '   ' }).success).toBe(false);
  });

  it('caps name at 40 chars (legacy input maxlength)', () => {
    expect(scenarioSchema.safeParse({ ...validScenario, name: 'x'.repeat(41) }).success).toBe(false);
    expect(scenarioSchema.safeParse({ ...validScenario, name: 'x'.repeat(40) }).success).toBe(true);
  });

  it('trims the name', () => {
    const parsed = scenarioSchema.parse({ ...validScenario, name: '  Hola  ' });
    expect(parsed.name).toBe('Hola');
  });
});

describe('toCalculatorInput', () => {
  it('maps freeMonths to rawFreeMonths and drops id/name', () => {
    const input = toCalculatorInput({ ...validScenario, freeMonths: 1 });
    expect(input.rawFreeMonths).toBe(1);
    expect(input).not.toHaveProperty('freeMonths');
    expect(input).not.toHaveProperty('id');
    expect(input).not.toHaveProperty('name');
  });
});

describe('DEFAULT_SCENARIOS', () => {
  it('has the 3 legacy scenarios', () => {
    expect(DEFAULT_SCENARIOS.map((s) => s.id)).toEqual(['cortland_0321', 'limite_1715', 'ideal_1650']);
  });

  it('all pass scenarioSchema', () => {
    for (const s of DEFAULT_SCENARIOS) {
      expect(scenarioSchema.safeParse(s).success, s.id).toBe(true);
    }
  });

  it('all run through the engine', () => {
    for (const s of DEFAULT_SCENARIOS) {
      const result = calculate(toCalculatorInput(s));
      expect(Number.isFinite(result.netTerm), s.id).toBe(true);
    }
  });

  it('cortland: 14m + 1 free month', () => {
    const cortland = DEFAULT_SCENARIOS[0];
    expect(cortland.leaseMonths).toBe(14);
    expect(cortland.freeMonths).toBe(1);
    expect(cortland.baseRentUsd).toBe(1918);
  });
});

describe('Palmetto baseline in state', () => {
  it('stateSchema defaults renewal + utilities when absent', () => {
    const parsed = stateSchema.parse(validState);
    expect(parsed.palmettoRenewalUsd).toBe(1936.61);
    expect(parsed.palmettoUtilitiesUsd).toBe(160);
  });

  it('toCalculatorInput sums the baseline (default and custom)', () => {
    expect(toCalculatorInput(validState).palmettoTotalUsd).toBe(2096.61);
    const custom = toCalculatorInput({ ...validState, palmettoRenewalUsd: 2000, palmettoUtilitiesUsd: 150 });
    expect(custom.palmettoTotalUsd).toBe(2150);
  });

  it('scenarios do not carry the baseline', () => {
    const scenario = scenarioSchema.parse({ ...validState, id: 'x', name: 'x', palmettoRenewalUsd: 1 });
    expect('palmettoRenewalUsd' in scenario).toBe(false);
  });

  it('first-run default is the 12-month term', () => {
    expect(DEFAULT_STATE.leaseMonths).toBe(12);
  });
});
