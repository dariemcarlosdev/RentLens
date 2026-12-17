'use client';

import {
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  type ChartOptions,
  type Plugin,
} from 'chart.js';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Line } from 'react-chartjs-2';
import type { CalculatorResult } from '@/features/calculation/calculator';
import { formatCompactUsd, formatMonth, formatSignedUsd, formatUsd } from '@/shared/format';
import type { ScenarioOverlay } from '@/features/comparison/overlays';
import { buildCostSeries } from '@/features/comparison/series';
import { BRASS, BRASS_INK, GRID, INK, LINE_STRONG, MUTED, OVERLAY_STYLES, TONE_COLOR } from '@/features/comparison/theme';
import type { VerdictTier } from '@/features/verdict/verdict';
import { PropertyTotals } from '@/features/comparison/PropertyTotals';
import { ScenarioPicker } from '@/features/comparison/ScenarioPicker';

// Canvas has no <Legend>/<Tooltip>: the readout above the chart and direct labels replace them.
ChartJS.register(LinearScale, PointElement, LineElement, Filler);

type Mode = 'savings' | 'cost';

const MODES: { id: Mode; label: string }[] = [
  { id: 'savings', label: 'Ahorro' },
  { id: 'cost', label: 'Costo' },
];

const YES = TONE_COLOR.yes;
const NO = TONE_COLOR.no;

const MIN_LABEL_GAP_PX = 16;

interface Props {
  result: CalculatorResult;
  leaseMonths: number;
  palmettoTotalUsd: number;
  baselineName: string;
  tier: VerdictTier;
  /** Other saved scenarios the user may draw over the savings line. */
  overlays?: ScenarioOverlay[];
}

/** Readout label that explains itself on hover, keyboard focus, or tap (touch has no hover). */
function ReadoutTerm({ id, label, lead, detail, align }: { id: string; label: ReactNode; lead: string; detail: string; align: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  return (
    <dt ref={ref} className="group/tip text-muted" onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}>
      <button
        type="button"
        aria-describedby={id}
        onClick={() => setOpen((value) => !value)}
        className="-my-2 flex items-center gap-2 py-2 text-left underline decoration-muted/60 decoration-dotted underline-offset-4 transition-colors hover:text-fg focus-visible:text-fg"
      >
        {label}
      </button>
      <span
        id={id}
        role="tooltip"
        className={`pointer-events-none absolute top-full z-20 mt-2 w-[min(17rem,calc(100vw-2rem))] rounded-lg bg-fg p-3 text-[13px] font-normal leading-snug text-white shadow-lg transition-opacity duration-150 ${align} ${
          open
            ? 'visible opacity-100'
            : 'invisible opacity-0 group-hover/tip:visible group-hover/tip:opacity-100 group-has-[:focus-visible]/tip:visible group-has-[:focus-visible]/tip:opacity-100'
        }`}
      >
        <span className="block font-medium">{lead}</span>
        <span className="mt-1 block text-white/75">{detail}</span>
      </span>
    </dt>
  );
}

/** True below Tailwind's `sm` breakpoint; the canvas needs it because padding and fonts are drawn in JS. */
function useCompact() {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 639px)');
    const sync = () => setCompact(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  return compact;
}

export function CostChart({ result, leaseMonths, palmettoTotalUsd, baselineName, tier, overlays = [] }: Props) {
  const [mode, setMode] = useState<Mode>('savings');
  const compact = useCompact();
  const [hoverMonth, setHoverMonth] = useState<number | null>(null);
  // Every visit starts with nothing selected; comparing is opt-in. Survives the mode toggle (state stays mounted).
  const [picks, setPicks] = useState<Record<string, number>>({});

  const shown = useMemo(
    () =>
      mode === 'savings'
        ? overlays
            .filter((overlay) => overlay.id in picks)
            .map((overlay) => ({ ...overlay, style: OVERLAY_STYLES[picks[overlay.id]] }))
        : [],
    [mode, overlays, picks],
  );
  const xMax = Math.max(leaseMonths, ...shown.map((overlay) => overlay.leaseMonths));
  const toggleOverlay = (id: string) =>
    setPicks((current) => {
      if (id in current) {
        return Object.fromEntries(Object.entries(current).filter(([key]) => key !== id));
      }
      const used = new Set(overlays.filter((overlay) => overlay.id in current).map((overlay) => current[overlay.id]));
      const slot = OVERLAY_STYLES.findIndex((_, index) => !used.has(index));
      return slot === -1 ? current : { ...current, [id]: slot };
    });

  const series = useMemo(
    () => buildCostSeries(result, leaseMonths, palmettoTotalUsd),
    [result, leaseMonths, palmettoTotalUsd],
  );
  const { beMonth } = result;
  const hasBreakEven = Number.isFinite(beMonth) && beMonth <= leaseMonths;
  const moveColor = TONE_COLOR[tier];

  const { data, options, plugin } = useMemo(() => {
    const point = (values: number[]) => values.map((y, x) => ({ x, y }));
    const datasets =
      mode === 'savings'
        ? [
            {
              label: 'Ahorro acumulado',
              data: point(series.savings),
              borderColor: INK,
              borderWidth: 3,
              pointRadius: 0,
              pointHoverRadius: 0,
              tension: 0,
              // Fill only reads cleanly for one line; with comparisons it muddies the crossings.
              fill: shown.length === 0 ? { target: 'origin', above: `${YES}26`, below: `${NO}26` } : false,
            },
            ...shown.map((overlay) => ({
              label: overlay.name,
              data: point(overlay.savings),
              borderColor: overlay.style.color,
              borderDash: overlay.style.dash,
              borderWidth: 1.75,
              pointRadius: 0,
              pointHoverRadius: 0,
              tension: 0,
              fill: false,
            })),
          ]
        : [
            { label: 'Renovar', data: point(series.stay), borderColor: MUTED, borderDash: [6, 4], borderWidth: 2, pointRadius: 0, pointHoverRadius: 0, tension: 0 },
            { label: 'Mudarse', data: point(series.move), borderColor: moveColor, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 0, tension: 0 },
          ];

    const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const options: ChartOptions<'line'> = {
      responsive: true,
      maintainAspectRatio: false,
      parsing: false,
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      animation: reduceMotion ? false : { duration: 250 },
      layout: { padding: { right: 10, left: compact ? 6 : 0, top: mode === 'cost' ? 30 : 6 } },
      onHover: (_event, elements) => setHoverMonth(elements.length ? elements[0].index : null),
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: {
          type: 'linear',
          min: 0,
          max: xMax,
          grid: { display: false },
          border: { color: GRID },
          // Hide the tick that would sit right next to the last month (M12 beside M13).
          ticks: { color: MUTED, stepSize: 2, callback: (v) => (Number(v) !== xMax && xMax - Number(v) < 2 ? '' : `M${v}`) },
        },
        y: {
          grace: mode === 'savings' ? '14%' : 0,
          ...(mode === 'cost' ? { min: 0 } : {}),
          border: { display: false },
          grid: {
            color: (ctx) => (mode === 'savings' && ctx.tick.value === 0 ? MUTED : GRID),
            lineWidth: 1,
          },
          ticks: { color: MUTED, maxTicksLimit: 6, callback: (v) => formatCompactUsd(Number(v)) },
        },
      },
    };

    const plugin: Plugin<'line'> = {
      id: 'rentlensMarkers',
      afterDatasetsDraw(chart) {
        const { ctx, chartArea: area, scales } = chart;
        const { x, y } = scales;
        const family = getComputedStyle(document.body).fontFamily;
        const text = (value: string, px: number, py: number, color: string, align: CanvasTextAlign, weight = 600) => {
          ctx.font = `${weight} 12px ${family}`;
          ctx.fillStyle = color;
          ctx.textAlign = align;
          ctx.textBaseline = 'middle';
          // Halo keeps labels legible where they cross a line.
          ctx.lineJoin = 'round';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#f6f7f9';
          ctx.strokeText(value, px, py);
          ctx.fillText(value, px, py);
        };

        ctx.save();

        // Rule 2 of the verdict: recover the spend within the first half of the term.
        const half = x.getPixelForValue(leaseMonths / 2);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = LINE_STRONG;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(half, area.top + 14);
        ctx.lineTo(half, area.bottom);
        ctx.stroke();
        ctx.setLineDash([]);
        text('Mitad del plazo', half, area.top + 6, MUTED, 'center', 500);

        // The zero line is the reference: above it moving wins, below it renewing wins.
        // Lines climb to the right, so the right end of the zero line is the empty corner.
        if (mode === 'savings') text('Renovar = $0', area.right - 4, y.getPixelForValue(0) - 10, MUTED, 'right', 500);

        // End values sit above the line end, right-aligned to it, so the plot can use the full width.
        // Rising lines get the label above (empty side); falling ones below.
        const last = series.labels.length - 1;
        const LABEL_OFFSET_PX = 14;
        const ends: { px: number; py: number; text: string; color: string; weight: number; above: boolean }[] = [];
        const endOf = (values: number[], month: number, label: string, color: string, weight: number) => {
          const falling = month > 0 && values[month] < values[month - 1];
          ends.push({ px: x.getPixelForValue(month), py: y.getPixelForValue(values[month]) + (falling ? LABEL_OFFSET_PX : -LABEL_OFFSET_PX), text: label, color, weight, above: !falling });
        };
        if (mode === 'savings') {
          endOf(series.savings, last, formatSignedUsd(series.savings[last]), shown.length > 0 ? INK : series.savings[last] >= 0 ? YES : NO, 700);
          for (const overlay of shown) {
            endOf(overlay.savings, overlay.leaseMonths, formatSignedUsd(overlay.savings[overlay.leaseMonths]), overlay.style.color, 600);
          }
          text(formatSignedUsd(series.savings[0]), x.getPixelForValue(0) + 8, y.getPixelForValue(series.savings[0]) + 16, NO, 'left', 700);
        } else {
          // Two near-parallel rising lines: below them the labels would cross the lines, so stack both above.
          // The upper line's label sits closest; colour and dash tell the two apart.
          const edge = x.getPixelForValue(last);
          const stayAbove = series.stay[last] >= series.move[last];
          const topY = y.getPixelForValue(Math.max(series.stay[last], series.move[last])) - LABEL_OFFSET_PX;
          const stay = { px: edge, text: 'Renovar', color: MUTED, weight: 600, above: true };
          const move = { px: edge, text: 'Mudarse', color: moveColor, weight: 700, above: true };
          ends.push({ ...(stayAbove ? stay : move), py: topY }, { ...(stayAbove ? move : stay), py: topY - MIN_LABEL_GAP_PX });
        }
        // End values often sit within a few pixels of each other. Labels above the lines stack upward and
        // labels below stack downward, so a collision never pushes a label onto the lines it names.
        const settle = (group: typeof ends, direction: 1 | -1) => {
          group.sort((a, b) => direction * (a.py - b.py));
          for (let i = 1; i < group.length; i++) {
            group[i].py = direction === 1 ? Math.max(group[i].py, group[i - 1].py + MIN_LABEL_GAP_PX) : Math.min(group[i].py, group[i - 1].py - MIN_LABEL_GAP_PX);
          }
        };
        settle(ends.filter((end) => !end.above), 1);
        settle(ends.filter((end) => end.above).sort((a, b) => b.py - a.py), -1);
        for (const end of ends) text(end.text, end.px, Math.max(end.py, 8), end.color, 'right', end.weight);

        if (hasBreakEven) {
          const bx = x.getPixelForValue(beMonth);
          const by = y.getPixelForValue(mode === 'savings' ? 0 : palmettoTotalUsd * beMonth);
          ctx.beginPath();
          ctx.arc(bx, by, 6.5, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = BRASS;
          ctx.fill();
          // Lines climb to the right, so the quadrant below-right of the dot is always empty.
          const label = `Equilibrio · mes ${formatMonth(beMonth)}`;
          ctx.font = `700 12px ${family}`;
          // Late break-even sits near the right edge: flip the label to the left so it is not clipped.
          const fits = bx + 8 + ctx.measureText(label).width <= chart.width;
          text(label, fits ? bx + 8 : bx - 8, by + 16, BRASS_INK, fits ? 'left' : 'right', 700);
        }

        const active = chart.getActiveElements();
        if (active.length) {
          const ax = active[0].element.x;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ax, area.top + 14);
          ctx.lineTo(ax, area.bottom);
          ctx.stroke();
          for (const item of active) {
            ctx.beginPath();
            ctx.arc(item.element.x, item.element.y, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = String(chart.data.datasets[item.datasetIndex].borderColor ?? INK);
            ctx.stroke();
          }
        }
        ctx.restore();
      },
    };

    return { data: { datasets }, options, plugin };
  }, [mode, series, shown, xMax, leaseMonths, beMonth, hasBreakEven, palmettoTotalUsd, moveColor, compact]);

  const month = Math.min(hoverMonth ?? leaseMonths, leaseMonths);
  const saved = series.savings[month];

  const note = !Number.isFinite(beMonth)
    ? 'Con estos números no recuperas el gasto: mudarte cuesta más al mes que renovar.'
    : beMonth > leaseMonths
      ? `Recuperas el gasto en el mes ${formatMonth(beMonth)}, después de terminar el plazo (${leaseMonths}).`
      : null;

  const summary = `Ahorro acumulado a ${leaseMonths} meses: ${formatSignedUsd(series.savings[leaseMonths])}. ${
    hasBreakEven ? `Equilibrio en el mes ${formatMonth(beMonth)}.` : 'Sin equilibrio dentro del plazo.'
  }${shown.map((o) => ` ${o.name}: ${formatSignedUsd(o.savings[o.leaseMonths])} a ${o.leaseMonths} meses.`).join('')}`;

  return (
    <section aria-labelledby="chart-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="chart-title" className="font-display text-lg font-semibold tracking-tight">
            {mode === 'savings' ? 'Ahorro acumulado' : 'Costo acumulado'}
          </h2>
          <p className="text-[13px] text-muted">
            {mode === 'savings' ? 'Lo que llevas ganado o perdido por mudarte, mes a mes' : `${baselineName} vs. mudarse`}
          </p>
        </div>
        <div role="group" aria-label="Vista del gráfico" className="flex shrink-0 rounded-lg bg-surface-2 p-0.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`min-h-11 rounded-md px-3 text-sm font-medium transition-colors ${
                mode === m.id ? 'bg-fg text-white' : 'text-muted hover:text-fg'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {mode === 'savings' && overlays.length > 0 && (
        <ScenarioPicker
          overlays={overlays}
          picks={picks}
          onToggle={toggleOverlay}
          onClear={() => setPicks({})}
          valueAt={(overlay) => {
            const value = overlay.savings[month];
            return value === undefined ? undefined : formatSignedUsd(value);
          }}
        />
      )}

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4" aria-live="off">
        <div className="relative">
          <ReadoutTerm
            id="tip-month"
            label="Mes"
            align="left-0"
            lead="Mes del contrato que estás mirando."
            detail={`Mueve el cursor sobre el gráfico para cambiarlo. Sin cursor, muestra el último mes (${leaseMonths}).`}
          />
          <dd className="mt-0.5 font-medium tabular-nums">{month} de {leaseMonths}</dd>
        </div>
        <div className="relative">
          <ReadoutTerm
            id="tip-stay"
            label="Renovar acumulado"
            align="right-0 sm:left-0 sm:right-auto"
            lead={`Lo que habrías pagado a ${baselineName} hasta este mes si renuevas.`}
            detail={`${formatUsd(palmettoTotalUsd)} al mes (renta + servicios) × ${month}.`}
          />
          <dd className="mt-0.5 font-medium tabular-nums">{formatUsd(series.stay[month])}</dd>
        </div>
        <div className="relative">
          <ReadoutTerm
            id="tip-move"
            label="Mudarse acumulado"
            align="left-0"
            lead="Lo que habrás gastado hasta este mes si te mudas."
            detail={`${formatUsd(result.sunkCost)} de gasto inicial que no se devuelve (fees, mudanza y doble renta de febrero) + ${formatUsd(result.newAllIn)} al mes × ${month}. Los depósitos se devuelven y no cuentan.`}
          />
          <dd className="mt-0.5 font-medium tabular-nums">{formatUsd(series.move[month])}</dd>
        </div>
        <div className="relative">
          <ReadoutTerm
            id="tip-savings"
            label={
              <>
                {shown.length > 0 && <svg aria-hidden width="22" height="8"><line x1="1" y1="4" x2="21" y2="4" stroke={INK} strokeWidth="3" /></svg>}
                {shown.length > 0 ? 'Actual' : 'Ahorro acumulado'}
              </>
            }
            align="right-0"
            lead="Renovar acumulado menos Mudarse acumulado."
            detail={`Verde: ya vas ganando por mudarte. Rojo: aún no recuperas el gasto inicial. ${
              hasBreakEven ? `Pasa a verde en el mes ${formatMonth(beMonth)}.` : 'Con estos números no llega a verde.'
            }`}
          />
          <dd className={`mt-0.5 font-semibold tabular-nums ${saved >= 0 ? 'text-yes' : 'text-no'}`}>{formatSignedUsd(saved)}</dd>
        </div>
      </dl>

      {mode === 'cost' && <PropertyTotals overlays={overlays} />}

      <div className="-mx-3 mt-3 h-[260px] min-h-[260px] touch-pan-y sm:mx-0 sm:h-[280px] sm:min-h-[280px]" role="img" aria-label={summary}>
        <Line key={`${mode}:${shown.map((o) => o.id).join()}`} data={data} options={options} plugins={[plugin]} />
      </div>
      {note && <p className="mt-2 text-[13px] text-muted">{note}</p>}
    </section>
  );
}
