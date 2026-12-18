import { describe, it, expect } from 'vitest';
import { scenarioFieldsSchema } from '../scenarios/schema';
import { DEFAULT_STATE, stateSchema } from './schema';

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

  it.each(['2027-01-01', '2027-01-31', '2027-02-22', '2027-03-01', '2027-03-02'])('accepts moveInDate %s', (moveInDate) => {
    expect(stateSchema.safeParse({ ...validState, moveInDate }).success).toBe(true);
  });

  it.each(['2027-02-30', 'tomorrow', ''])(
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

  it('defaults the refund to 1700 and accepts 0', () => {
    expect(stateSchema.parse(validState).palmettoRefundUsd).toBe(1700);
    expect(stateSchema.parse({ ...validState, palmettoRefundUsd: 0 }).palmettoRefundUsd).toBe(0);
  });

  it('rejects a negative refund', () => {
    expect(stateSchema.safeParse({ ...validState, palmettoRefundUsd: -1 }).success).toBe(false);
  });

  it('defaults the current lease end to 2027-03-01 and accepts another valid date', () => {
    expect(stateSchema.parse(validState).palmettoLeaseEndDate).toBe('2027-03-01');
    expect(stateSchema.parse({ ...validState, palmettoLeaseEndDate: '2027-04-15' }).palmettoLeaseEndDate).toBe('2027-04-15');
  });

  it.each(['2027-02-30', 'nope', ''])('rejects lease end %j', (palmettoLeaseEndDate) => {
    expect(stateSchema.safeParse({ ...validState, palmettoLeaseEndDate }).success).toBe(false);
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


describe('stateSchema locale', () => {
  it('defaults to es and accepts en', () => {
    expect(DEFAULT_STATE.locale).toBe('es');
    const rest: Record<string, unknown> = { ...DEFAULT_STATE };
    delete rest.locale;
    expect(stateSchema.parse(rest).locale).toBe('es');
    expect(stateSchema.parse({ ...rest, locale: 'en' }).locale).toBe('en');
    expect(stateSchema.safeParse({ ...rest, locale: 'fr' }).success).toBe(false);
  });
});

describe('stateSchema tourSeen', () => {
  it('defaults to false and is never part of a scenario', () => {
    expect(DEFAULT_STATE.tourSeen).toBe(false);
    const rest: Record<string, unknown> = { ...DEFAULT_STATE };
    delete rest.tourSeen;
    expect(stateSchema.parse(rest).tourSeen).toBe(false);
    expect(stateSchema.parse({ ...rest, tourSeen: true }).tourSeen).toBe(true);
    expect(scenarioFieldsSchema.shape).not.toHaveProperty('tourSeen');
  });
});
