import { PALMETTO_TOTAL, type CalculatorResult } from './calculator';

export interface CostSeries {
  labels: number[];
  stay: number[];
  move: number[];
}

/** Cumulative cost by month: renewing at Palmetto vs paying sunk cost up front then the new all-in. */
export function buildCostSeries(
  { sunkCost, newAllIn }: Pick<CalculatorResult, 'sunkCost' | 'newAllIn'>,
  leaseMonths: number,
  palmettoTotalUsd: number = PALMETTO_TOTAL,
): CostSeries {
  const labels = Array.from({ length: leaseMonths + 1 }, (_, month) => month);
  return {
    labels,
    stay: labels.map((m) => Math.round(palmettoTotalUsd * m)),
    move: labels.map((m) => Math.round(sunkCost + newAllIn * m)),
  };
}
