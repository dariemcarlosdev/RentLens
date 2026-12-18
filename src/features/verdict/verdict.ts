import { DEFAULT_PROPERTY_NAME, type CalculatorInput, type CalculatorResult } from '@/features/calculation/calculator';
import { formatMonth, formatUsd } from '@/shared/format';
import { DEFAULT_LOCALE, messages, type Messages, type VerdictArgs } from '@/shared/i18n/messages';

export type VerdictTier = 'yes' | 'marginal' | 'no';

export interface Verdict {
  tier: VerdictTier;
  badge: string;
  title: string;
  detail: string;
}

export function getVerdict(
  result: CalculatorResult,
  input: CalculatorInput,
  baselineName: string = DEFAULT_PROPERTY_NAME,
  m: Messages['verdict'] = messages[DEFAULT_LOCALE].verdict,
): Verdict {
  const { leaseMonths, propType, palmettoTotalUsd } = input;
  const { sunkCost, netTerm, netMonthlyReal, beMonth, overlapDays, compensates } = result;
  const args: VerdictArgs = {
    months: leaseMonths,
    name: baselineName,
    palmetto: formatUsd(palmettoTotalUsd),
    sunk: formatUsd(sunkCost),
    sunkDesc: (propType === 'condo' ? m.sunkCondo : m.sunkComplex) + (overlapDays > 0 ? m.overlap(overlapDays) : ''),
    netGain: formatUsd(netTerm),
    netLoss: formatUsd(Math.abs(netTerm)),
    month: formatMonth(beMonth),
  };

  if (compensates) return { tier: 'yes', badge: m.yesBadge, title: m.yesTitle, detail: m.yesDetail(args) };
  if (netMonthlyReal > 0) return { tier: 'marginal', badge: m.marginalBadge, title: m.marginalTitle, detail: m.marginalDetail(args) };
  return { tier: 'no', badge: m.noBadge, title: m.noTitle, detail: m.noDetail(args) };
}
