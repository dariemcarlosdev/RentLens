// Zod payload schemas + scenario defaults. No React/DB imports (shared by API routes and client).
import { z } from 'zod';
import { ALLOWED_TERMS, getOverlapDays, type CalculatorInput } from './calculator';

const MOVE_IN_MIN = '2027-02-01';
const MOVE_IN_MAX = '2027-03-01';
const MAX_MONEY_USD = 100_000;
const MAX_FREE_MONTHS = 24;
const MAX_NAME_LENGTH = 40;

const money = z.number().finite().min(0).max(MAX_MONEY_USD);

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

export const stateSchema = z.object({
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
});

export const scenarioSchema = stateSchema.extend({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
});

export type CalculatorState = z.infer<typeof stateSchema>;
export type Scenario = z.infer<typeof scenarioSchema>;

/** API/DB use `freeMonths` (legacy backup format); the engine calls it `rawFreeMonths`. */
export function toCalculatorInput(state: CalculatorState): CalculatorInput {
  const { freeMonths, ...rest } = state;
  const input: CalculatorInput & Partial<Scenario> = { ...rest, rawFreeMonths: freeMonths };
  delete input.id;
  delete input.name;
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
} as const;

export const DEFAULT_SCENARIOS: readonly Scenario[] = [
  {
    ...SHARED_DEFAULTS,
    id: 'cortland_0321',
    name: 'Cortland #0321',
    leaseMonths: 14,
    baseRentUsd: 1918,
    freeMonths: 1,
  },
  {
    ...SHARED_DEFAULTS,
    id: 'limite_1715',
    name: 'Límite $1,715',
    leaseMonths: 12,
    baseRentUsd: 1715,
    freeMonths: 0,
  },
  {
    ...SHARED_DEFAULTS,
    id: 'ideal_1650',
    name: 'Ideal $1,650',
    leaseMonths: 12,
    baseRentUsd: 1650,
    freeMonths: 0,
  },
];
