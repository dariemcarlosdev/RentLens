import { describe, it, expect } from 'vitest';
import { formatCompactUsd, formatRentPerSqft, formatMonth, formatSignedUsd, formatUsd } from '@/shared/format';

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

  it('formats compact axis money', () => {
    expect(formatCompactUsd(0)).toBe('$0');
    expect(formatCompactUsd(749)).toBe('$749');
    expect(formatCompactUsd(2000)).toBe('$2k');
    expect(formatCompactUsd(1500)).toBe('$1.5k');
    expect(formatCompactUsd(-1000)).toBe('-$1k');
  });
});

describe('formatRentPerSqft', () => {
  it('shows dollars per sqft with cents', () => {
    expect(formatRentPerSqft(1918, 700)).toBe('$2.74/sqft');
  });

  it('is null without a usable sqft', () => {
    expect(formatRentPerSqft(1918, null)).toBeNull();
    expect(formatRentPerSqft(1918, 0)).toBeNull();
  });
});
