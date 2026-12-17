import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SCENARIOS,
  DEFAULT_STATE,
  scenarioFieldsSchema,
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
  it('defaults the baseline name when absent', () => {
    const parsed = stateSchema.parse(validState);
    expect(parsed.palmettoName).toBe('Palmetto Place');
  });

  it('trims a custom baseline name and rejects empty or oversized ones', () => {
    expect(stateSchema.parse({ ...validState, palmettoName: '  Casa Azul  ' }).palmettoName).toBe('Casa Azul');
    expect(stateSchema.safeParse({ ...validState, palmettoName: '   ' }).success).toBe(false);
    expect(stateSchema.safeParse({ ...validState, palmettoName: 'x'.repeat(41) }).success).toBe(false);
  });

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

describe('unit details (sqft, beds, baths)', () => {
  it('defaults when absent: sqft null, 1 bed, 1 bath, Palmetto 700 sqft', () => {
    const parsed = stateSchema.parse(validState);
    expect(parsed).toMatchObject({ sqft: null, beds: 1, baths: 1, palmettoSqft: 700 });
  });

  it('accepts a real unit and keeps it through scenarioSchema', () => {
    const parsed = scenarioSchema.parse({ ...validScenario, sqft: 650, beds: 2, baths: 1.5 });
    expect(parsed).toMatchObject({ sqft: 650, beds: 2, baths: 1.5 });
  });

  it.each([0, -5, 650.5, 5001, '650'])('rejects sqft %j', (sqft) => {
    expect(stateSchema.safeParse({ ...validState, sqft }).success).toBe(false);
  });

  it.each([{ beds: -1 }, { beds: 1.5 }, { beds: 7 }, { baths: 0 }, { baths: 1.25 }, { baths: 7 }])(
    'rejects %j',
    (patch) => {
      expect(stateSchema.safeParse({ ...validState, ...patch }).success).toBe(false);
    },
  );

  it('rejects palmettoSqft below 1', () => {
    expect(stateSchema.safeParse({ ...validState, palmettoSqft: 0 }).success).toBe(false);
  });

  it('never leaks into the engine input', () => {
    const input = toCalculatorInput({ ...validScenario, sqft: 650, beds: 1, baths: 1, palmettoSqft: 700 });
    for (const key of ['sqft', 'beds', 'baths', 'palmettoSqft']) expect(input).not.toHaveProperty(key);
  });

  it('seeded scenarios start with unknown sqft and 1/1', () => {
    for (const s of DEFAULT_SCENARIOS) expect(s).toMatchObject({ sqft: null, beds: 1, baths: 1 });
  });
});

describe('toCalculatorInput', () => {
  it('maps freeMonths to rawFreeMonths and drops id/name', () => {
    const input = toCalculatorInput({ ...scenarioSchema.parse(validScenario), freeMonths: 1 });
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
    const fields = scenarioFieldsSchema.parse(validState);
    expect(toCalculatorInput(fields).palmettoTotalUsd).toBe(2096.61);
    const custom = toCalculatorInput({ ...fields, palmettoRenewalUsd: 2000, palmettoUtilitiesUsd: 150 });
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

describe('isReference', () => {
  it('defaults to false so older payloads still parse', () => {
    expect(scenarioSchema.parse(validScenario).isReference).toBe(false);
  });

  it('accepts true and rejects non-booleans', () => {
    expect(scenarioSchema.parse({ ...validScenario, isReference: true }).isReference).toBe(true);
    expect(scenarioSchema.safeParse({ ...validScenario, isReference: 'yes' }).success).toBe(false);
  });

  it('is not part of the calculator state and never reaches the engine', () => {
    expect(stateSchema.shape).not.toHaveProperty('isReference');
    expect(toCalculatorInput({ ...scenarioSchema.parse({ ...validScenario, isReference: true }) })).not.toHaveProperty('isReference');
  });

  it('flags the Ideal and Límite defaults as references, not Cortland', () => {
    const flags = Object.fromEntries(DEFAULT_SCENARIOS.map((s) => [s.id, s.isReference]));
    expect(flags).toEqual({ cortland_0321: false, limite_1715: true, ideal_1650: true });
  });
});
