// Pure financial engine. No React, DOM, or DB imports.

export const PALMETTO_TOTAL = 2096.61;
export const PALMETTO_REFUND = 1700;
export const ALLOWED_TERMS = [12, 13, 14, 16] as const;

const VACATE_DATE = '2027-03-01';
const FEBRUARY_DAYS = 28;
export const MIN_REAL_MONTHLY_GAIN_USD = 100;
const MS_PER_DAY = 86_400_000;

export type PropType = 'complex' | 'condo';

export interface CalculatorInput {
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
  propType: 'complex',
  leaseMonths: 12,
  baseRentUsd: 0,
  rawFreeMonths: 0,
  addMonthlyFeesUsd: 0,
  appFeeUsd: 0,
  adminFeeUsd: 0,
  moveInFeesUsd: 0,
  physicalMoveUsd: 400,
  moveInDate: VACATE_DATE,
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

/** Calendar days between moveInDate and 2027-03-01, clamped to 0..28. */
export function getOverlapDays(moveInDate: string): number {
  const days = Math.round((parseIsoDateUtc(VACATE_DATE) - parseIsoDateUtc(moveInDate)) / MS_PER_DAY);
  return Math.min(FEBRUARY_DAYS, Math.max(0, days));
}

export function calculate(input: CalculatorInput): CalculatorResult {
  const {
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
  } = input;

  const freeMonths = Math.min(leaseMonths, Math.max(0, rawFreeMonths));
  const effectiveBase = (baseRentUsd * (leaseMonths - freeMonths)) / leaseMonths;
  const newAllIn = effectiveBase + addMonthlyFeesUsd;

  const isCondo = propType === 'condo';
  const entryFees = appFeeUsd + adminFeeUsd + (isCondo ? moveInFeesUsd : 0);
  const depositVal = isCondo ? baseRentUsd : moveInFeesUsd;
  const lastMonthVal = isCondo ? baseRentUsd : 0;

  const overlapDays = getOverlapDays(moveInDate);
  const overlapCost = overlapDays > 0 ? Math.round((newAllIn / FEBRUARY_DAYS) * overlapDays) : 0;

  const sunkCost = entryFees + physicalMoveUsd + overlapCost;
  const moveInUpfront = baseRentUsd + lastMonthVal + depositVal;
  const totalCashNeeded = moveInUpfront + sunkCost;
  const netCashAfterRefund = totalCashNeeded - PALMETTO_REFUND;

  const monthlyDiff = PALMETTO_TOTAL - newAllIn;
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
