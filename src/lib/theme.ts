import type { VerdictTier } from './verdict';

// Canvas can't read CSS vars; keep in sync with globals.css @theme.
export const TONE_COLOR: Record<VerdictTier, string> = {
  yes: '#0b7a4b',
  marginal: '#96590a',
  no: '#bd2b2b',
};
export const MUTED = '#566070';
export const GRID = '#e6e8ec';
export const INK = '#0e1217';
export const LINE_STRONG = '#c5cad3';
export const BRASS = '#b08a4e';
export const BRASS_INK = '#8a6a2f';
