import { PALMETTO_REFUND, type CalculatorInput, type CalculatorResult } from '@/features/calculation/calculator';
import { formatMonth, formatUsd } from '@/shared/format';

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 border-b border-line py-2 last:border-b-0 ${strong ? 'font-semibold text-fg' : 'text-muted'}`}>
      <dt>{label}</dt>
      <dd className="text-fg">{value}</dd>
    </div>
  );
}

export function ReceiptPanel({ result, input, baselineName }: { result: CalculatorResult; input: CalculatorInput; baselineName: string }) {
  const condo = input.propType === 'condo';
  return (
    <section aria-labelledby="receipt-title" className="text-sm">
      <h2 id="receipt-title" className="font-display text-lg font-semibold tracking-tight">
        Recibo de entrada
      </h2>
      <p className="text-[13px] text-muted">
        {condo ? 'Condominio' : 'Complejo'} · {input.leaseMonths} meses
      </p>

      <dl className="mt-2">
        <Row label="Primer mes de renta" value={formatUsd(input.baseRentUsd)} />
        {condo && <Row label="Último mes (adelantado)" value={formatUsd(result.lastMonthVal)} />}
        <Row label="Depósito reembolsable" value={formatUsd(result.depositVal)} />
        <Row label="Efectivo al entrar" value={formatUsd(result.moveInUpfront)} strong />
      </dl>

      <h3 className="mt-5 text-[13px] font-medium text-fg">Gastos no reembolsables</h3>
      <dl className="mt-1">
        <Row label={condo ? 'Fees (app + admin + HOA)' : 'Fees (app + admin)'} value={formatUsd(result.entryFees)} />
        <Row label="Mudanza física" value={formatUsd(input.physicalMoveUsd)} />
        {result.overlapDays > 0 && <Row label={`Doble renta (${result.overlapDays}d feb)`} value={formatUsd(result.overlapCost)} />}
        <Row label="Total no reembolsable" value={formatUsd(result.sunkCost)} strong />
      </dl>

      <h3 className="mt-5 text-[13px] font-medium text-fg">Efectivo</h3>
      <dl className="mt-1">
        <Row label="Efectivo total necesario" value={formatUsd(result.totalCashNeeded)} />
        <Row label={`Reintegro ${baselineName}`} value={`-${formatUsd(PALMETTO_REFUND)}`} />
        <Row label="Efectivo neto tras reintegro" value={formatUsd(result.netCashAfterRefund)} strong />
      </dl>

      <p className="mt-3 text-[13px] text-muted">
        Costo mensual nuevo {formatUsd(result.newAllIn)} · equilibrio mes {formatMonth(result.beMonth)}
      </p>
    </section>
  );
}
