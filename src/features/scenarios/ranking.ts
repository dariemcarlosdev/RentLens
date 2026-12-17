import { calculate } from '@/features/calculation/calculator';
import type { PriceBaseline } from '@/features/settings/schema';
import { toCalculatorInput, type Scenario } from './schema';
import { getVerdict, type VerdictTier } from '@/features/verdict/verdict';

/** A lead smaller than this (USD/month) is noise, not a winner. */
export const MIN_LEAD_USD = 5;

export interface RankedScenario {
  scenario: Scenario;
  /** Engine `netMonthlyReal` against the current Palmetto baseline. */
  net: number;
  tier: VerdictTier;
}

export interface Ranking {
  /** Real apartments, best monthly net first (saved order on ties). */
  properties: RankedScenario[];
  /** Target rents (Ideal, Límite): shown apart, in saved order. */
  references: RankedScenario[];
  /** Top property with its lead over the runner-up; null when there is nothing to compare or the lead is noise. */
  best: (RankedScenario & { lead: number }) | null;
}

export function rankScenarios(scenarios: Scenario[], baseline: PriceBaseline): Ranking {
  const rows = scenarios.map((scenario): RankedScenario => {
    const input = toCalculatorInput({ ...scenario, ...baseline });
    const result = calculate(input);
    return { scenario, net: result.netMonthlyReal, tier: getVerdict(result, input).tier };
  });

  const properties = rows.filter((row) => !row.scenario.isReference).sort((a, b) => b.net - a.net);
  const references = rows.filter((row) => row.scenario.isReference);

  const lead = properties.length >= 2 ? properties[0].net - properties[1].net : 0;
  const best = lead >= MIN_LEAD_USD ? { ...properties[0], lead } : null;
  return { properties, references, best };
}
