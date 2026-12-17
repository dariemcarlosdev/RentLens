// Live calculator state = one scenario's fields + the current-lease baseline.
import { z } from 'zod';
import { DEFAULT_SCENARIOS, scenarioFieldsSchema } from '@/features/scenarios/schema';
import { baselineShape } from '@/features/settings/schema';

export const stateSchema = scenarioFieldsSchema.extend(baselineShape);

export type CalculatorState = z.infer<typeof stateSchema>;

/** First-run state when Neon has none: the 12-month "Límite" scenario with the default Palmetto baseline. */
export const DEFAULT_STATE: CalculatorState = stateSchema.parse(
  DEFAULT_SCENARIOS.find((scenario) => scenario.id === 'limite_1715'),
);
