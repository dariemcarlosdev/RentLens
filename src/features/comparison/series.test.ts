import { describe, it, expect } from 'vitest';
import { buildCostSeries } from '@/features/comparison/series';
import { PALMETTO_TOTAL } from '@/features/calculation/calculator';

describe('buildCostSeries', () => {
  it('has leaseMonths + 1 points, labelled 0..n', () => {
    const s = buildCostSeries({ sunkCost: 1000, newAllIn: 2000 }, 12);
    expect(s.labels).toHaveLength(13);
    expect(s.labels[0]).toBe(0);
    expect(s.labels[12]).toBe(12);
    expect(s.stay).toHaveLength(13);
    expect(s.move).toHaveLength(13);
  });

  it('stay = PALMETTO_TOTAL * m rounded; move = sunk + newAllIn * m rounded', () => {
    const s = buildCostSeries({ sunkCost: 1099.4, newAllIn: 1940.6 }, 14);
    expect(s.stay[0]).toBe(0);
    expect(s.stay[3]).toBe(Math.round(PALMETTO_TOTAL * 3));
    expect(s.move[0]).toBe(1099);
    expect(s.move[14]).toBe(Math.round(1099.4 + 1940.6 * 14));
  });

  it('stay uses a custom Palmetto total when given', () => {
    const s = buildCostSeries({ sunkCost: 0, newAllIn: 2000 }, 12, 2200);
    expect(s.stay[3]).toBe(6600);
  });

  it('savings = stay - move: starts at -sunkCost, ends at the net term', () => {
    const s = buildCostSeries({ sunkCost: 749, newAllIn: 1810 }, 12, 2097);
    expect(s.savings[0]).toBe(-749);
    expect(s.savings[12]).toBe(Math.round((2097 - 1810) * 12 - 749));
  });

  it('savings crosses zero between the months around the break-even', () => {
    const s = buildCostSeries({ sunkCost: 749, newAllIn: 1810 }, 12, 2097);
    // monthlyDiff 287 -> beMonth ~2.6
    expect(s.savings[2]).toBeLessThan(0);
    expect(s.savings[3]).toBeGreaterThan(0);
  });

  it('savings never recovers when the new place costs more', () => {
    const s = buildCostSeries({ sunkCost: 500, newAllIn: 2200 }, 12, 2097);
    expect(Math.max(...s.savings)).toBeLessThanOrEqual(0);
  });
});
