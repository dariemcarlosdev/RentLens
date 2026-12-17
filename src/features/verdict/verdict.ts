import { DEFAULT_PROPERTY_NAME, type CalculatorInput, type CalculatorResult } from '@/features/calculation/calculator';
import { formatMonth, formatUsd } from '@/shared/format';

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
): Verdict {
  const { leaseMonths, propType, palmettoTotalUsd } = input;
  const { sunkCost, netTerm, netMonthlyReal, beMonth, overlapDays, compensates } = result;
  const sunkDesc =
    (propType === 'condo' ? 'mudanza + Application y Move-in Fees' : 'mudanza + Application Fees (Non-Refundable)') +
    (overlapDays > 0 ? ` + ${overlapDays}d doble renta feb` : '');
  const sunk = formatUsd(sunkCost);
  const palmetto = formatUsd(palmettoTotalUsd);

  if (compensates) {
    return {
      tier: 'yes',
      badge: 'COMPENSA MUDARSE',
      title: 'Mudanza financieramente rentable',
      detail: `Ahorras +${formatUsd(netTerm)} netos en ${leaseMonths} meses frente a ${baselineName} (${palmetto}/mes). Recuperas los ${sunk} de ${sunkDesc} en el mes ${formatMonth(beMonth)}.`,
    };
  }
  if (netMonthlyReal > 0) {
    return {
      tier: 'marginal',
      badge: 'NO COMPENSA SOLO POR DINERO',
      title: 'Ahorro insuficiente frente al esfuerzo de mudarte',
      detail: `Tras descontar ${sunk} de ${sunkDesc}, te quedan +${formatUsd(netTerm)} netos en ${leaseMonths} meses (recuperas ese gasto en el mes ${formatMonth(beMonth)}).`,
    };
  }
  return {
    tier: 'no',
    badge: 'NO COMPENSA',
    title: 'Pierdes dinero frente a renovar',
    detail: `Frente a ${baselineName} (${palmetto}/mes todo incluido), terminas en -${formatUsd(Math.abs(netTerm))} tras descontar ${sunk} de ${sunkDesc}.`,
  };
}
