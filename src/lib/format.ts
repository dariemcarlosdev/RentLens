const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export const formatUsd = (value: number): string => usd.format(value);

export function formatSignedUsd(value: number): string {
  const rounded = Math.round(value);
  return `${rounded < 0 ? '-' : '+'}${usd.format(Math.abs(rounded))}`;
}

export const formatMonth = (month: number): string => (Number.isFinite(month) ? month.toFixed(1) : '—');
