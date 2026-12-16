import { calculate } from './calculator';
import { buildCostSeries } from './series';
import { toCalculatorInput, type Baseline, type Scenario } from './schemas';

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
}

/**
 * Savings curve of each saved scenario, using the current Palmetto baseline
 * (it is global, scenarios never carry their own). The active scenario is
 * skipped: it already is the main line.
 */
export function buildScenarioOverlays(
  scenarios: Scenario[],
  baseline: Baseline,
  activeId: string | null,
): ScenarioOverlay[] {
  return scenarios
    .filter((scenario) => scenario.id !== activeId)
    .map((scenario) => {
      const input = toCalculatorInput({ ...scenario, ...baseline });
      const result = calculate(input);
      const { savings } = buildCostSeries(result, input.leaseMonths, input.palmettoTotalUsd);
      return { id: scenario.id, name: scenario.name, leaseMonths: input.leaseMonths, isReference: scenario.isReference, netMonthlyUsd: result.netMonthlyReal, savings };
    });
}
