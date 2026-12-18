import { type CalculatorInput, type CalculatorResult } from '@/features/calculation/calculator';
import { formatMonth, formatUsd } from '@/shared/format';
import { useI18n } from '@/shared/i18n';

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 border-b border-line py-2 last:border-b-0 ${strong ? 'font-semibold text-fg' : 'text-muted'}`}>
      <dt>{label}</dt>
      <dd className="text-fg">{value}</dd>
    </div>
  );
}

export function ReceiptPanel({ result, input, baselineName }: { result: CalculatorResult; input: CalculatorInput; baselineName: string }) {
  const { t } = useI18n();
  const r = t.receipt;
  const condo = input.propType === 'condo';
  return (
    <section aria-labelledby="receipt-title" className="text-sm">
      <h2 id="receipt-title" className="font-display text-lg font-semibold tracking-tight">
        {r.title}
      </h2>
      <p className="text-[13px] text-muted">
        {r.meta(condo ? r.condo : r.complex, input.leaseMonths)}
      </p>

      <dl className="mt-2">
        <Row label={r.firstMonth} value={formatUsd(input.baseRentUsd)} />
        {condo && <Row label={r.lastMonth} value={formatUsd(result.lastMonthVal)} />}
        <Row label={r.deposit} value={formatUsd(result.depositVal)} />
        <Row label={r.cashIn} value={formatUsd(result.moveInUpfront)} strong />
      </dl>

      <h3 className="mt-5 text-[13px] font-medium text-fg">{r.nonRefundableTitle}</h3>
      <dl className="mt-1">
        <Row label={condo ? r.feesCondo : r.feesComplex} value={formatUsd(result.entryFees)} />
        <Row label={r.physicalMove} value={formatUsd(input.physicalMoveUsd)} />
        {result.overlapDays > 0 && <Row label={r.overlap(result.overlapDays)} value={formatUsd(result.overlapCost)} />}
        <Row label={r.totalNonRefundable} value={formatUsd(result.sunkCost)} strong />
      </dl>

      <h3 className="mt-5 text-[13px] font-medium text-fg">{r.cashTitle}</h3>
      <dl className="mt-1">
        <Row label={r.totalCash} value={formatUsd(result.totalCashNeeded)} />
        <Row label={r.refund(baselineName)} value={`-${formatUsd(input.palmettoRefundUsd)}`} />
        <Row label={r.netCash} value={formatUsd(result.netCashAfterRefund)} strong />
      </dl>

      <p className="mt-3 text-[13px] text-muted">
        {r.footer(formatUsd(result.newAllIn), formatMonth(result.beMonth))}
      </p>
    </section>
  );
}
