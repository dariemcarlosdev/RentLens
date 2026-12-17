import { calculate } from '@/features/calculation/calculator';
import { buildCostSeries } from '@/features/comparison/series';
import { toCalculatorInput, type Scenario } from '@/features/scenarios/schema';
import type { PriceBaseline } from '@/features/settings/schema';

export interface ScenarioOverlay {
  id: string;
  name: string;
  leaseMonths: number;
  /** Target rent (Ideal, Límite) rather than a real apartment: pickers list it apart. */
  isReference: boolean;
  /** Engine `netMonthlyReal`: comparable across lease terms, so it is the ranking metric. */
  netMonthlyUsd: number;
  /** Cumulative savings vs renewing, months 0..leaseMonths. */
  savings: number[];
  /** Cumulative cost of renewing at Palmetto over this scenario's own term. */
  stayTotalUsd: number;
  /** Cumulative cost of moving to this scenario over its own term (non-refundable entry + monthly). */
  moveTotalUsd: number;
}

/**
 * Savings curve of each saved scenario, using the current Palmetto baseline
 * (it is global, scenarios never carry their own). The active scenario is
 * skipped: it already is the main line.
 */
export function buildScenarioOverlays(
  scenarios: Scenario[],
  baseline: PriceBaseline,
  activeId: string | null,
): ScenarioOverlay[] {
  return scenarios
    .filter((scenario) => scenario.id !== activeId)
    .map((scenario) => {
      const input = toCalculatorInput({ ...scenario, ...baseline });
      const result = calculate(input);
      const { savings, stay, move } = buildCostSeries(result, input.leaseMonths, input.palmettoTotalUsd);
      return {
        id: scenario.id,
        name: scenario.name,
        leaseMonths: input.leaseMonths,
        isReference: scenario.isReference,
        netMonthlyUsd: result.netMonthlyReal,
        savings,
        stayTotalUsd: stay[input.leaseMonths],
        moveTotalUsd: move[input.leaseMonths],
      };
    });
}

/** Real saved properties only (no Ideal/Límite targets), best monthly net first. */
export function rankProperties(overlays: ScenarioOverlay[]): ScenarioOverlay[] {
  return overlays.filter((overlay) => !overlay.isReference).sort((a, b) => b.netMonthlyUsd - a.netMonthlyUsd);
}
