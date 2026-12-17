import { describe, it, expect } from 'vitest';
import { DEFAULT_STATE, stateSchema } from './schema';
import { scenarioFieldsSchema, scenarioSchema, toCalculatorInput } from '@/features/scenarios/schema';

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

describe('unit details (sqft, beds, baths) in state', () => {
  it('defaults when absent: sqft null, 1 bed, 1 bath, Palmetto 700 sqft', () => {
    const parsed = stateSchema.parse(validState);
    expect(parsed).toMatchObject({ sqft: null, beds: 1, baths: 1, palmettoSqft: 700 });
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

  it('isReference is not part of the calculator state', () => {
    expect(stateSchema.shape).not.toHaveProperty('isReference');
  });
});

