// Zod payload schemas + scenario defaults. No React/DB imports (shared by API routes and client).
import { z } from 'zod';
import {
  ALLOWED_TERMS,
  DEFAULT_PROPERTY_NAME,
  getOverlapDays,
  getPalmettoTotal,
  PALMETTO_RENEWAL,
  PALMETTO_SQFT,
  PALMETTO_UTILITIES,
  type CalculatorInput,
} from './calculator';

const MOVE_IN_MIN = '2027-02-01';
const MOVE_IN_MAX = '2027-03-01';
const MAX_MONEY_USD = 100_000;
const MAX_FREE_MONTHS = 24;
export const MAX_NAME_LENGTH = 40;
const MAX_SQFT = 5000;
const MAX_ROOMS = 6;

const money = z.number().finite().min(0).max(MAX_MONEY_USD);
const sqft = z.number().int().min(1).max(MAX_SQFT);

const leaseMonths = z
  .number()
  .refine((n) => (ALLOWED_TERMS as readonly number[]).includes(n), {
    message: `leaseMonths debe ser uno de ${ALLOWED_TERMS.join(', ')}`,
  });

const moveInDate = z
  .string()
  .refine(
    (date) => {
      try {
        getOverlapDays(date); // throws on malformed / impossible calendar dates
      } catch {
        return false;
      }
      return date >= MOVE_IN_MIN && date <= MOVE_IN_MAX;
    },
    { message: `moveInDate debe ser una fecha válida entre ${MOVE_IN_MIN} y ${MOVE_IN_MAX}` },
  );

/** Fields that define one what-if scenario (saved per scenario). */
export const scenarioFieldsSchema = z.object({
  propType: z.enum(['complex', 'condo']),
  leaseMonths,
  moveInDate,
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

/** Palmetto Place baseline: a real-world fact shared by every scenario, so it lives only in the current state. */
const baselineShape = {
  palmettoRenewalUsd: money.default(PALMETTO_RENEWAL),
  palmettoUtilitiesUsd: money.default(PALMETTO_UTILITIES),
  palmettoSqft: sqft.default(PALMETTO_SQFT),
  palmettoName: z.string().trim().min(1).max(MAX_NAME_LENGTH).default(DEFAULT_PROPERTY_NAME),
};
export const stateSchema = scenarioFieldsSchema.extend(baselineShape);

export const scenarioSchema = scenarioFieldsSchema.extend({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  /** A target rent (e.g. "Ideal", "Límite") rather than a real apartment: ranked apart from properties. */
  isReference: z.boolean().default(false),
});

export type CalculatorState = z.infer<typeof stateSchema>;
export type ScenarioFields = z.infer<typeof scenarioFieldsSchema>;
export type Scenario = z.infer<typeof scenarioSchema>;
/** Numeric part of the baseline: all that ranking and overlays need. */
export type PriceBaseline = Pick<CalculatorState, 'palmettoRenewalUsd' | 'palmettoUtilitiesUsd' | 'palmettoSqft'>;
export type Baseline = PriceBaseline & Pick<CalculatorState, 'palmettoName'>;

/**
 * API/DB use `freeMonths` (legacy backup format); the engine calls it `rawFreeMonths`.
 * Palmetto baseline fields are optional: a plain scenario falls back to the defaults.
 */
export function toCalculatorInput(state: ScenarioFields & Partial<Baseline>): CalculatorInput {
  const {
    freeMonths,
    palmettoRenewalUsd = PALMETTO_RENEWAL,
    palmettoUtilitiesUsd = PALMETTO_UTILITIES,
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
  };
  delete input.id;
  delete input.name;
  delete input.isReference;
  return input;
}

const SHARED_DEFAULTS = {
  propType: 'complex',
  moveInDate: MOVE_IN_MAX,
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

/** First-run state when Neon has none: the 12-month "Límite" scenario with the default Palmetto baseline. */
export const DEFAULT_STATE: CalculatorState = stateSchema.parse(
  DEFAULT_SCENARIOS.find((scenario) => scenario.id === 'limite_1715'),
);
