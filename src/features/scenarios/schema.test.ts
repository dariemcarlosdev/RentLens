import { describe, it, expect } from 'vitest';
import { DEFAULT_SCENARIOS, scenarioFieldsSchema, scenarioSchema, toCalculatorInput } from './schema';
import { calculate } from '@/features/calculation/calculator';

const validState = {
  propType: 'complex' as const,
  leaseMonths: 12,
  moveInDate: '2027-03-01',
  paysDoubleRent: true,
  prorateEntryMonth: true,
  baseRentUsd: 1715,
  freeMonths: 0,
  addMonthlyFeesUsd: 160,
  appFeeUsd: 99,
  adminFeeUsd: 250,
  moveInFeesUsd: 373,
  physicalMoveUsd: 400,
};
const validScenario = { ...validState, id: 'limite_1715', name: 'Límite' };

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
  it('accepts a real unit and keeps it through scenarioSchema', () => {
    const parsed = scenarioSchema.parse({ ...validScenario, sqft: 650, beds: 2, baths: 1.5 });
    expect(parsed).toMatchObject({ sqft: 650, beds: 2, baths: 1.5 });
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

describe('Palmetto baseline in scenarios', () => {
  it('toCalculatorInput sums the baseline (default and custom)', () => {
    const fields = scenarioFieldsSchema.parse(validState);
    expect(toCalculatorInput(fields).palmettoTotalUsd).toBe(2096.61);
    const custom = toCalculatorInput({ ...fields, palmettoRenewalUsd: 2000, palmettoUtilitiesUsd: 150 });
    expect(custom.palmettoTotalUsd).toBe(2150);
  });

  it('toCalculatorInput carries the refund (default and custom)', () => {
    const fields = scenarioFieldsSchema.parse(validState);
    expect(toCalculatorInput(fields).palmettoRefundUsd).toBe(1700);
    expect(toCalculatorInput({ ...fields, palmettoRefundUsd: 900 }).palmettoRefundUsd).toBe(900);
  });

  it('scenarios do not carry the baseline', () => {
    const scenario = scenarioSchema.parse({ ...validState, id: 'x', name: 'x', palmettoRenewalUsd: 1 });
    expect('palmettoRenewalUsd' in scenario).toBe(false);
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

describe('isReference', () => {
  it('defaults to false so older payloads still parse', () => {
    expect(scenarioSchema.parse(validScenario).isReference).toBe(false);
  });

  it('accepts true and rejects non-booleans', () => {
    expect(scenarioSchema.parse({ ...validScenario, isReference: true }).isReference).toBe(true);
    expect(scenarioSchema.safeParse({ ...validScenario, isReference: 'yes' }).success).toBe(false);
  });

  it('never reaches the engine', () => {
    expect(toCalculatorInput({ ...scenarioSchema.parse({ ...validScenario, isReference: true }) })).not.toHaveProperty('isReference');
  });

  it('flags the Ideal and Límite defaults as references, not Cortland', () => {
    const flags = Object.fromEntries(DEFAULT_SCENARIOS.map((s) => [s.id, s.isReference]));
    expect(flags).toEqual({ cortland_0321: false, limite_1715: true, ideal_1650: true });
  });
});

describe('paysDoubleRent', () => {
  const { paysDoubleRent: _omit, ...legacy } = validScenario;
  void _omit;

  it('defaults to true for payloads saved before the field existed', () => {
    expect(scenarioSchema.parse(legacy).paysDoubleRent).toBe(true);
  });

  it('reaches the engine and removes the double rent until lease end when false', () => {
    const moveIn = { ...validScenario, moveInDate: '2027-01-01' };
    const paying = calculate(toCalculatorInput(scenarioSchema.parse({ ...moveIn, paysDoubleRent: true })));
    const transfer = calculate(toCalculatorInput(scenarioSchema.parse({ ...moveIn, paysDoubleRent: false })));
    expect(paying.overlapDays).toBe(59); // Jan 1 -> Mar 1, no longer capped at 28
    expect(transfer.overlapDays).toBe(0);
    expect(transfer.sunkCost).toBe(paying.sunkCost - paying.overlapCost);
  });
});

describe('prorateEntryMonth and palmettoLeaseEndDate', () => {
  const { prorateEntryMonth: _omit, ...legacy } = validScenario;
  void _omit;
  const dec26 = { ...validScenario, moveInDate: '2026-12-26' };

  it('defaults proration to true for payloads saved before the field existed', () => {
    expect(scenarioSchema.parse(legacy).prorateEntryMonth).toBe(true);
  });

  it('proration reaches the engine: 65 days vs 59 when billing starts the next month', () => {
    const on = calculate(toCalculatorInput(scenarioSchema.parse({ ...dec26, prorateEntryMonth: true })));
    const off = calculate(toCalculatorInput(scenarioSchema.parse({ ...dec26, prorateEntryMonth: false })));
    expect(on.overlapDays).toBe(65);
    expect(off.overlapDays).toBe(59);
  });

  it('the baseline lease end reaches the engine and defaults to 2027-03-01', () => {
    const fields = scenarioSchema.parse(dec26);
    expect(toCalculatorInput(fields).palmettoLeaseEndDate).toBe('2027-03-01');
    const early = calculate(toCalculatorInput({ ...fields, palmettoLeaseEndDate: '2027-01-31' }));
    expect(early.overlapDays).toBe(36);
  });
});
