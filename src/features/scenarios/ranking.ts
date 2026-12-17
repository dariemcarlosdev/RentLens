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
  /** Engine `compensates`: real monthly gain and break-even inside half the term. */
  compensates: boolean;
  /** Engine `beMonth`; Infinity when the move never pays back. */
  beMonth: number;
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
    return {
      scenario,
      net: result.netMonthlyReal,
      tier: getVerdict(result, input).tier,
      compensates: result.compensates,
      beMonth: result.beMonth,
    };
  });

  const properties = rows.filter((row) => !row.scenario.isReference).sort((a, b) => b.net - a.net);
  const references = rows.filter((row) => row.scenario.isReference);

  const lead = properties.length >= 2 ? properties[0].net - properties[1].net : 0;
  const best = lead >= MIN_LEAD_USD ? { ...properties[0], lead } : null;
  return { properties, references, best };
}

export type WinnerState =
  | { kind: 'hidden' }
  /** No saved property pays off; `closest` is the one with the highest monthly net. */
  | { kind: 'none'; closest: RankedScenario }
  /** The top two properties that pay off are within MIN_LEAD_USD of each other. */
  | { kind: 'tie'; leaders: [RankedScenario, RankedScenario] }
  | { kind: 'active'; winner: RankedScenario }
  | { kind: 'other'; winner: RankedScenario };

/**
 * What the best-scenario strip should say. The winner is the best-net property that actually
 * compensates (a higher-net one can still fail the break-even rule), so it can differ from the
 * dropdown's "Mejor" badge, which ranks by net alone.
 */
export function getWinnerState(ranking: Ranking, activeId: string | null): WinnerState {
  const { properties } = ranking;
  if (properties.length < 2) return { kind: 'hidden' };

  const paying = properties.filter((row) => row.compensates);
  if (paying.length === 0) return { kind: 'none', closest: properties[0] };

  const [winner, runnerUp] = paying;
  if (runnerUp && winner.net - runnerUp.net < MIN_LEAD_USD) return { kind: 'tie', leaders: [winner, runnerUp] };
  return winner.scenario.id === activeId ? { kind: 'active', winner } : { kind: 'other', winner };
}
