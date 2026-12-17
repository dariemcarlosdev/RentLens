import { describe, it, expect } from 'vitest';
import { getVerdict } from '@/features/verdict/verdict';
import { calculate, DEFAULT_INPUT } from '@/features/calculation/calculator';

const run = (over: Partial<typeof DEFAULT_INPUT>) => {
  const input = { ...DEFAULT_INPUT, ...over };
  return { input, result: calculate(input) };
};

describe('getVerdict', () => {
  it('yes when compensates', () => {
    const { input, result } = run({ baseRentUsd: 1500, addMonthlyFeesUsd: 0, physicalMoveUsd: 0 });
    expect(result.compensates).toBe(true);
    const v = getVerdict(result, input);
    expect(v.tier).toBe('yes');
    expect(v.badge).toBe('COMPENSA MUDARSE');
    expect(v.detail).toContain('12 meses');
  });

  it('uses the custom baseline name in the detail', () => {
    const { input, result } = run({ baseRentUsd: 1500, addMonthlyFeesUsd: 0, physicalMoveUsd: 0 });
    const v = getVerdict(result, input, 'Casa Azul');
    expect(v.detail).toContain('Casa Azul');
    expect(v.detail).not.toContain('Palmetto Place');
  });

  it('marginal when positive net but not compensating', () => {
    const { input, result } = run({ baseRentUsd: 1850, addMonthlyFeesUsd: 160, physicalMoveUsd: 400, appFeeUsd: 99, adminFeeUsd: 250 });
    expect(result.netMonthlyReal).toBeGreaterThan(0);
    expect(result.compensates).toBe(false);
    expect(getVerdict(result, input).tier).toBe('marginal');
    expect(getVerdict(result, input).badge).toBe('NO COMPENSA SOLO POR DINERO');
  });

  it('no when net is zero or negative', () => {
    const { input, result } = run({ baseRentUsd: 2200 });
    expect(result.netMonthlyReal).toBeLessThanOrEqual(0);
    const v = getVerdict(result, input);
    expect(v.tier).toBe('no');
    expect(v.title).toBe('Pierdes dinero frente a renovar');
  });

  it('mentions double rent only when overlap days > 0', () => {
    const a = run({ baseRentUsd: 1500, moveInDate: '2027-03-01' });
    const b = run({ baseRentUsd: 1500, moveInDate: '2027-02-22' });
    expect(getVerdict(a.result, a.input).detail).not.toContain('de traslape');
    expect(getVerdict(b.result, b.input).detail).toContain('7d de traslape');
  });

  it('condo wording includes Move-in Fees', () => {
    const { input, result } = run({ propType: 'condo', baseRentUsd: 1500 });
    expect(getVerdict(result, input).detail).toContain('Move-in Fees');
  });
});
