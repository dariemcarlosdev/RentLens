import type { VerdictTier } from '@/features/verdict/verdict';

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

// Compared scenarios: three distinct hues (none is a verdict green/amber/red or the brass accent),
// each also told apart by dash pattern so color is never the only cue. All >=4.5:1 on the canvas.
export const OVERLAY_STYLES = [
  { color: '#1f4de0', dash: [6, 4] },
  { color: '#7a3fc4', dash: [2, 3] },
  { color: '#0e7c86', dash: [10, 3, 2, 3] },
];
