import { describe, it, expect } from 'vitest';
import { formatMonth, formatSignedUsd, formatUsd } from './format';

describe('format', () => {
  it('formats USD with no decimals', () => {
    expect(formatUsd(2096.61)).toBe('$2,097');
    expect(formatUsd(0)).toBe('$0');
    expect(formatUsd(-1700)).toBe('-$1,700');
  });

  it('signs money explicitly', () => {
    expect(formatSignedUsd(77.4)).toBe('+$77');
    expect(formatSignedUsd(-707)).toBe('-$707');
    expect(formatSignedUsd(0)).toBe('+$0');
  });

  it('formats break-even month, Infinity as dash', () => {
    expect(formatMonth(7.14)).toBe('7.1');
    expect(formatMonth(Infinity)).toBe('—');
  });
});
