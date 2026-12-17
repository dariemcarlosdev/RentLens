// Pure financial engine. No React, DOM, or DB imports.

// Palmetto Place all-in baseline = renewal rent + utilities (both editable in settings).
export const PALMETTO_UTILITIES = 160;
export const PALMETTO_RENEWAL = 1936.61;
export const PALMETTO_TOTAL = 2096.61; // PALMETTO_RENEWAL + PALMETTO_UTILITIES
/** Default refundable deposit returned on vacating (editable in settings). */
export const PALMETTO_REFUND = 1700;
/** Palmetto Place unit size (informational, never enters the engine). */
export const PALMETTO_SQFT = 700;
/** Display name of the renewal baseline property (editable in settings). */
export const DEFAULT_PROPERTY_NAME = 'Palmetto Place';
export const ALLOWED_TERMS = [12, 13, 14, 16] as const;

/** Default end of the current lease: the day the old unit is vacated (editable in settings). */
export const PALMETTO_LEASE_END = '2027-03-01';
/** Per-day divisor of the overlap formula (CLAUDE.md: newAllIn / 28 * overlapDays). */
const FEBRUARY_DAYS = 28;
export const MIN_REAL_MONTHLY_GAIN_USD = 100;
const MS_PER_DAY = 86_400_000;

export type PropType = 'complex' | 'condo';

export interface CalculatorInput {
  /** Palmetto Place all-in monthly cost (renewal + utilities). */
  palmettoTotalUsd: number;
  /** Deposit refunded when vacating Palmetto Place; only affects net cash. */
  palmettoRefundUsd: number;
  propType: PropType;
  leaseMonths: number;
  baseRentUsd: number;
  rawFreeMonths: number;
  addMonthlyFeesUsd: number;
  appFeeUsd: number;
  adminFeeUsd: number;
  moveInFeesUsd: number;
  physicalMoveUsd: number;
  moveInDate: string; // YYYY-MM-DD
  /** False when the old unit stops billing at move-in (e.g. transfer inside the same complex): no double rent until lease end. */
  paysDoubleRent: boolean;
  /** True when the new unit bills the partial entry month from move-in; false when billing starts on the 1st of the next month. */
  prorateEntryMonth: boolean;
  /** Last day the old unit bills (YYYY-MM-DD); overlap is counted up to here. */
  palmettoLeaseEndDate: string;
}

export interface CalculatorResult {
  freeMonths: number;
  effectiveBase: number;
  newAllIn: number;
  entryFees: number;
  depositVal: number;
  lastMonthVal: number;
  overlapDays: number;
  overlapCost: number;
  sunkCost: number;
  moveInUpfront: number;
  totalCashNeeded: number;
  netCashAfterRefund: number;
  monthlyDiff: number;
  netTerm: number;
  netMonthlyReal: number;
  beMonth: number;
  compensates: boolean;
}

export const DEFAULT_INPUT: CalculatorInput = {
  palmettoTotalUsd: PALMETTO_TOTAL,
  palmettoRefundUsd: PALMETTO_REFUND,
  propType: 'complex',
  leaseMonths: 12,
  baseRentUsd: 0,
  rawFreeMonths: 0,
  addMonthlyFeesUsd: 0,
  appFeeUsd: 0,
  adminFeeUsd: 0,
  moveInFeesUsd: 0,
  physicalMoveUsd: 400,
  moveInDate: PALMETTO_LEASE_END,
  paysDoubleRent: true,
  prorateEntryMonth: true,
  palmettoLeaseEndDate: PALMETTO_LEASE_END,
};

function parseIsoDateUtc(date: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new RangeError(`Invalid date format: "${date}" (expected YYYY-MM-DD)`);
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const ms = Date.UTC(year, month - 1, day);
  const roundTrip = new Date(ms);
  if (
    roundTrip.getUTCFullYear() !== year ||
    roundTrip.getUTCMonth() !== month - 1 ||
    roundTrip.getUTCDate() !== day
  ) {
    throw new RangeError(`Invalid calendar date: "${date}"`);
  }
  return ms;
}

/** All-in Palmetto monthly cost, rounded to cents to avoid float drift (1936.61 + 160). */
export function getPalmettoTotal(renewalUsd: number, utilitiesUsd: number): number {
  return Math.round((renewalUsd + utilitiesUsd) * 100) / 100;
}

/** True for a real YYYY-MM-DD calendar date. */
export function isValidIsoDate(date: string): boolean {
  try {
    parseIsoDateUtc(date);
    return true;
  } catch {
    return false;
  }
}

/** Days left in the move-in month counting the move-in day; 0 when moving in on the 1st (a full month, not a stub). */
function getEntryMonthDays(moveInDate: string): number {
  const ms = parseIsoDateUtc(moveInDate);
  const date = new Date(ms);
  if (date.getUTCDate() === 1) return 0;
  const daysInMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  return daysInMonth - date.getUTCDate() + 1;
}

export interface OverlapOptions {
  paysDoubleRent?: boolean;
  prorateEntryMonth?: boolean;
}

/**
 * Days billed by the new unit while the old unit is already paid (double rent).
 * - Old unit keeps billing (`paysDoubleRent`): every billed day from move-in to the lease end.
 * - Transfer (`!paysDoubleRent`): only the partial entry month, already paid at the old unit.
 * - Without proration the new unit starts billing on the 1st of the next month.
 * Never negative; moving in on or after the lease end yields 0.
 */
export function getOverlapDays(
  moveInDate: string,
  leaseEndDate: string = PALMETTO_LEASE_END,
  { paysDoubleRent = true, prorateEntryMonth = true }: OverlapOptions = {},
): number {
  const untilLeaseEnd = Math.max(0, Math.round((parseIsoDateUtc(leaseEndDate) - parseIsoDateUtc(moveInDate)) / MS_PER_DAY));
  const entryMonthDays = getEntryMonthDays(moveInDate);
  if (!paysDoubleRent) return prorateEntryMonth ? Math.min(entryMonthDays, untilLeaseEnd) : 0;
  return Math.max(0, untilLeaseEnd - (prorateEntryMonth ? 0 : entryMonthDays));
}

export function calculate(input: CalculatorInput): CalculatorResult {
  const {
    palmettoTotalUsd,
    palmettoRefundUsd,
    propType,
    leaseMonths,
    baseRentUsd,
    rawFreeMonths,
    addMonthlyFeesUsd,
    appFeeUsd,
    adminFeeUsd,
    moveInFeesUsd,
    physicalMoveUsd,
    moveInDate,
    paysDoubleRent,
    prorateEntryMonth,
    palmettoLeaseEndDate,
  } = input;

  const freeMonths = Math.min(leaseMonths, Math.max(0, rawFreeMonths));
  const effectiveBase = (baseRentUsd * (leaseMonths - freeMonths)) / leaseMonths;
  const newAllIn = effectiveBase + addMonthlyFeesUsd;

  const isCondo = propType === 'condo';
  const entryFees = appFeeUsd + adminFeeUsd + (isCondo ? moveInFeesUsd : 0);
  const depositVal = isCondo ? baseRentUsd : moveInFeesUsd;
  const lastMonthVal = isCondo ? baseRentUsd : 0;

  const overlapDays = getOverlapDays(moveInDate, palmettoLeaseEndDate, { paysDoubleRent, prorateEntryMonth });
  const overlapCost = overlapDays > 0 ? Math.round((newAllIn / FEBRUARY_DAYS) * overlapDays) : 0;

  const sunkCost = entryFees + physicalMoveUsd + overlapCost;
  const moveInUpfront = baseRentUsd + lastMonthVal + depositVal;
  const totalCashNeeded = moveInUpfront + sunkCost;
  const netCashAfterRefund = totalCashNeeded - palmettoRefundUsd;

  const monthlyDiff = palmettoTotalUsd - newAllIn;
  const netTerm = monthlyDiff * leaseMonths - sunkCost;
  const netMonthlyReal = netTerm / leaseMonths;
  const beMonth = monthlyDiff > 0 ? sunkCost / monthlyDiff : Infinity;
  const compensates = netMonthlyReal >= MIN_REAL_MONTHLY_GAIN_USD && beMonth <= leaseMonths / 2;

  return {
    freeMonths,
    effectiveBase,
    newAllIn,
    entryFees,
    depositVal,
    lastMonthVal,
    overlapDays,
    overlapCost,
    sunkCost,
    moveInUpfront,
    totalCashNeeded,
    netCashAfterRefund,
    monthlyDiff,
    netTerm,
    netMonthlyReal,
    beMonth,
    compensates,
  };
}
