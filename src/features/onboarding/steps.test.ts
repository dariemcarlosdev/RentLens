import { describe, it, expect } from 'vitest';
import { messages } from '@/shared/i18n/messages';
import { TOUR_STEPS } from './steps';

describe('tour steps', () => {
  it.each(['es', 'en'] as const)('%s has one non-empty title/body per step', (locale) => {
    const { steps } = messages[locale].tour;
    expect(steps).toHaveLength(TOUR_STEPS.length);
    steps.forEach((step) => {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.body.length).toBeGreaterThan(0);
    });
  });

  it('uses unique data-tour selectors', () => {
    expect(new Set(TOUR_STEPS.map((s) => s.selector)).size).toBe(TOUR_STEPS.length);
  });

  it('formats the progress counter per language', () => {
    expect(messages.es.tour.progress(2, 6)).toBe('2 de 6');
    expect(messages.en.tour.progress(2, 6)).toBe('2 of 6');
  });
});
