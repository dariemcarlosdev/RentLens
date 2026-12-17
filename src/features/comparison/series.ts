import { PALMETTO_TOTAL, type CalculatorResult } from '@/features/calculation/calculator';

export interface CostSeries {
  labels: number[];
  stay: number[];
  move: number[];
  /** stay - move: negative until break-even, then positive. */
  savings: number[];
}

/** Cumulative cost by month: renewing at Palmetto vs paying sunk cost up front then the new all-in. */
export function buildCostSeries(
  { sunkCost, newAllIn }: Pick<CalculatorResult, 'sunkCost' | 'newAllIn'>,
  leaseMonths: number,
  palmettoTotalUsd: number = PALMETTO_TOTAL,
): CostSeries {
  const labels = Array.from({ length: leaseMonths + 1 }, (_, month) => month);
  const stay = labels.map((m) => Math.round(palmettoTotalUsd * m));
  const move = labels.map((m) => Math.round(sunkCost + newAllIn * m));
  return { labels, stay, move, savings: stay.map((value, i) => value - move[i]) };
}
