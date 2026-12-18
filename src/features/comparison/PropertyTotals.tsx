import { formatSignedUsd, formatUsd } from '@/shared/format';
import { useI18n } from '@/shared/i18n';
import { rankProperties, type ScenarioOverlay } from '@/features/comparison/overlays';

interface Props {
  overlays: ScenarioOverlay[];
}

/**
 * Cost view companion: total spent by each saved property over its own term and what that is worth against
 * renewing. Real properties only, best monthly net first. Bars share one scale so rows compare at a glance.
 *
 * Long lists scroll inside a fixed height (5½ rows, so the half row peeking out signals more below) instead of
 * growing: the chart under it never jumps. Scroll chaining stays on so a finger at the end keeps moving the page.
 */
export function PropertyTotals({ overlays }: Props) {
  const { t } = useI18n();
  const ranked = rankProperties(overlays);
  if (ranked.length === 0) return null;

  const maxAbsDelta = Math.max(1, ...ranked.map((o) => Math.abs(o.stayTotalUsd - o.moveTotalUsd)));

  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-[15px] font-semibold tracking-tight">{t.totals.title}</h3>
        <span className="text-xs tabular-nums text-muted">{ranked.length}</span>
      </div>
      <p className="text-[13px] text-muted">{t.totals.subtitle}</p>

      <div
        role="region"
        aria-label={t.totals.region}
        tabIndex={0}
        className="mt-2 max-h-72 overflow-y-auto rounded-md [scrollbar-width:thin]"
      >
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead className="sticky top-0 z-10 bg-bg text-left text-xs font-medium text-muted">
            <tr>
              <th scope="col" className="border-b border-line-strong py-1.5 pr-3 font-medium">{t.totals.colProperty}</th>
              <th scope="col" className="whitespace-nowrap border-b border-line-strong px-3 py-1.5 text-right font-medium">{t.totals.colTotal}</th>
              <th scope="col" className="w-[6.5rem] whitespace-nowrap border-b border-line-strong py-1.5 pl-3 text-right font-medium sm:w-32">{t.totals.colVs}</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((overlay) => {
              const delta = overlay.stayTotalUsd - overlay.moveTotalUsd;
              const share = Math.max(6, (Math.abs(delta) / maxAbsDelta) * 100);
              return (
                <tr key={overlay.id}>
                  <th scope="row" className="w-full max-w-0 border-b border-line py-2.5 pr-3 text-left font-normal">
                    <span className="block truncate font-medium" title={overlay.name}>{overlay.name}</span>
                    <span className="block text-xs text-muted">{t.totals.months(overlay.leaseMonths)}</span>
                  </th>
                  <td className="whitespace-nowrap border-b border-line px-3 py-2.5 text-right font-medium tabular-nums">
                    {formatUsd(overlay.moveTotalUsd)}
                  </td>
                  <td className="border-b border-line py-2.5 pl-3 text-right">
                    <span className={`block font-semibold tabular-nums ${delta >= 0 ? 'text-yes' : 'text-no'}`}>
                      {formatSignedUsd(delta)}
                    </span>
                    <span aria-hidden className="mt-1 flex h-1 justify-end rounded-full bg-surface-2">
                      <span className={`h-full rounded-full ${delta >= 0 ? 'bg-yes' : 'bg-no'}`} style={{ width: `${share}%` }} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
