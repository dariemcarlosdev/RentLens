// Live calculator state = one scenario's fields + the current-lease baseline.
import { z } from 'zod';
import { DEFAULT_SCENARIOS, scenarioFieldsSchema } from '@/features/scenarios/schema';
import { baselineShape } from '@/features/settings/schema';
import { DEFAULT_LOCALE, LOCALES } from '@/shared/i18n/messages';

// Interface language and tour flag are app-wide like the baseline: scenarios never carry them, only the live state row does.
export const stateSchema = scenarioFieldsSchema.extend(baselineShape).extend({
  locale: z.enum(LOCALES).default(DEFAULT_LOCALE),
  // First-run tour accepted or dismissed; global like the language, never part of a scenario.
  tourSeen: z.boolean().default(false),
});

export type CalculatorState = z.infer<typeof stateSchema>;

/** First-run state when Neon has none: the 12-month "Límite" scenario with the default Palmetto baseline. */
export const DEFAULT_STATE: CalculatorState = stateSchema.parse(
  DEFAULT_SCENARIOS.find((scenario) => scenario.id === 'limite_1715'),
);
