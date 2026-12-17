// Zod payload schemas + defaults for one saved scenario. No React/DB imports (shared by API routes and client).
import { z } from 'zod';
import {
  ALLOWED_TERMS,
  getPalmettoTotal,
  isValidIsoDate,
  PALMETTO_LEASE_END,
  PALMETTO_REFUND,
  PALMETTO_RENEWAL,
  PALMETTO_UTILITIES,
  type CalculatorInput,
} from '@/features/calculation/calculator';
import type { Baseline } from '@/features/settings/schema';
import { MAX_NAME_LENGTH, money, sqft } from '@/shared/validation';

const MAX_FREE_MONTHS = 24;
const MAX_ROOMS = 6;

const leaseMonths = z
  .number()
  .refine((n) => (ALLOWED_TERMS as readonly number[]).includes(n), {
    message: `leaseMonths debe ser uno de ${ALLOWED_TERMS.join(', ')}`,
  });

// Any real calendar date; the overlap is counted up to the current lease end.
const moveInDate = z.string().refine(isValidIsoDate, { message: 'moveInDate debe ser una fecha válida (YYYY-MM-DD)' });

/** Fields that define one what-if scenario (saved per scenario). */
export const scenarioFieldsSchema = z.object({
  propType: z.enum(['complex', 'condo']),
  leaseMonths,
  moveInDate,
  // false = old unit stops billing at move-in (same-complex transfer): no double rent until lease end.
  paysDoubleRent: z.boolean().default(true),
  // false = the new unit starts billing on the 1st of the next month (no partial entry month).
  prorateEntryMonth: z.boolean().default(true),
  baseRentUsd: money,
  freeMonths: z.number().finite().min(0).max(MAX_FREE_MONTHS),
  addMonthlyFeesUsd: money,
  appFeeUsd: money,
  adminFeeUsd: money,
  moveInFeesUsd: money,
  physicalMoveUsd: money,
  // Informational only: never reach the engine (see toCalculatorInput).
  sqft: sqft.nullable().default(null),
  beds: z.number().int().min(0).max(MAX_ROOMS).default(1),
  baths: z
    .number()
    .min(0.5)
    .max(MAX_ROOMS)
    .refine((n) => Number.isInteger(n * 2), { message: 'baths va en pasos de 0.5' })
    .default(1),
});

export const scenarioSchema = scenarioFieldsSchema.extend({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  /** A target rent (e.g. "Ideal", "Límite") rather than a real apartment: ranked apart from properties. */
  isReference: z.boolean().default(false),
});

export type ScenarioFields = z.infer<typeof scenarioFieldsSchema>;
export type Scenario = z.infer<typeof scenarioSchema>;
/**
 * API/DB use `freeMonths` (legacy backup format); the engine calls it `rawFreeMonths`.
 * Palmetto baseline fields are optional: a plain scenario falls back to the defaults.
 */
export function toCalculatorInput(state: ScenarioFields & Partial<Baseline>): CalculatorInput {
  const {
    freeMonths,
    palmettoRenewalUsd = PALMETTO_RENEWAL,
    palmettoUtilitiesUsd = PALMETTO_UTILITIES,
    palmettoRefundUsd = PALMETTO_REFUND,
    palmettoLeaseEndDate = PALMETTO_LEASE_END,
    sqft: _sqft,
    beds: _beds,
    baths: _baths,
    palmettoSqft: _palmettoSqft,
    palmettoName: _palmettoName,
    ...rest
  } = state;
  void [_sqft, _beds, _baths, _palmettoSqft, _palmettoName]; // informational: keep out of the engine input
  const input: CalculatorInput & Partial<Scenario> = {
    ...rest,
    rawFreeMonths: freeMonths,
    palmettoTotalUsd: getPalmettoTotal(palmettoRenewalUsd, palmettoUtilitiesUsd),
    palmettoRefundUsd,
    palmettoLeaseEndDate,
  };
  delete input.id;
  delete input.name;
  delete input.isReference;
  return input;
}

const SHARED_DEFAULTS = {
  propType: 'complex',
  moveInDate: PALMETTO_LEASE_END,
  paysDoubleRent: true,
  prorateEntryMonth: true,
  addMonthlyFeesUsd: 160,
  appFeeUsd: 99,
  adminFeeUsd: 250,
  moveInFeesUsd: 373,
  physicalMoveUsd: 400,
  sqft: null,
  beds: 1,
  baths: 1,
} as const;

export const DEFAULT_SCENARIOS: readonly Scenario[] = [
  {
    ...SHARED_DEFAULTS,
    id: 'cortland_0321',
    name: 'Cortland #0321',
    isReference: false,
    leaseMonths: 14,
    baseRentUsd: 1918,
    freeMonths: 1,
  },
  {
    ...SHARED_DEFAULTS,
    id: 'limite_1715',
    name: 'Límite $1,715',
    isReference: true,
    leaseMonths: 12,
    baseRentUsd: 1715,
    freeMonths: 0,
  },
  {
    ...SHARED_DEFAULTS,
    id: 'ideal_1650',
    name: 'Ideal $1,650',
    isReference: true,
    leaseMonths: 12,
    baseRentUsd: 1650,
    freeMonths: 0,
  },
];
