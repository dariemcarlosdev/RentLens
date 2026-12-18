import { describe, it, expect } from 'vitest';
import { messages, isLocale, DEFAULT_LOCALE } from './messages';
import { getVerdict } from '@/features/verdict/verdict';
import { calculate, DEFAULT_INPUT } from '@/features/calculation/calculator';

/** Flatten to "path:kind" so en and es must expose the same keys with the same value types. */
const shape = (node: unknown, path = ''): string[] =>
  node && typeof node === 'object'
    ? Object.entries(node).flatMap(([key, value]) => shape(value, `${path}.${key}`))
    : [`${path}:${typeof node}`];

describe('messages', () => {
  it('en mirrors the es shape', () => {
    expect(shape(messages.en).sort()).toEqual(shape(messages.es).sort());
  });

  it('defaults to Spanish and validates locales', () => {
    expect(DEFAULT_LOCALE).toBe('es');
    expect(isLocale('en')).toBe(true);
    expect(isLocale('fr')).toBe(false);
  });

  it('produces an English verdict', () => {
    const input = { ...DEFAULT_INPUT, baseRentUsd: 1500, addMonthlyFeesUsd: 0, physicalMoveUsd: 0 };
    const v = getVerdict(calculate(input), input, 'Palmetto Place', messages.en.verdict);
    expect(v.badge).not.toBe(getVerdict(calculate(input), input).badge);
    expect(v.detail).toContain('12 months');
  });
});
