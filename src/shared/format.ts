const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export const formatUsd = (value: number): string => usd.format(value);

export function formatSignedUsd(value: number): string {
  const rounded = Math.round(value);
  return `${rounded < 0 ? '-' : '+'}${usd.format(Math.abs(rounded))}`;
}

export const formatMonth = (month: number): string => (Number.isFinite(month) ? month.toFixed(1) : '—');

/** Axis-sized money: $749, $2k, $1.5k, -$1k. */
export function formatCompactUsd(value: number): string {
  const abs = Math.abs(Math.round(value));
  const sign = value < 0 && abs > 0 ? '-' : '';
  if (abs < 1000) return `${sign}$${abs}`;
  return `${sign}$${parseFloat((abs / 1000).toFixed(1))}k`;
}

/** Rent per square foot: $2.74/sqft. null when the size is unknown. */
export function formatRentPerSqft(rentUsd: number, sqft: number | null): string | null {
  if (!sqft || sqft <= 0) return null;
  return `$${(rentUsd / sqft).toFixed(2)}/sqft`;
}
