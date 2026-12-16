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
import { useMemo, useState } from 'react';
import { Line } from 'react-chartjs-2';
import type { CalculatorResult } from '@/lib/calculator';
import { formatCompactUsd, formatMonth, formatSignedUsd, formatUsd } from '@/lib/format';
import { buildCostSeries } from '@/lib/series';
import { BRASS, BRASS_INK, GRID, INK, LINE_STRONG, MUTED, TONE_COLOR } from '@/lib/theme';
import type { VerdictTier } from '@/lib/verdict';

// Canvas has no <Legend>/<Tooltip>: the readout above the chart and direct labels replace them.
ChartJS.register(LinearScale, PointElement, LineElement, Filler);

type Mode = 'savings' | 'cost';

const MODES: { id: Mode; label: string }[] = [
  { id: 'savings', label: 'Ahorro' },
  { id: 'cost', label: 'Costo' },
];

const YES = TONE_COLOR.yes;
const NO = TONE_COLOR.no;

interface Props {
  result: CalculatorResult;
  leaseMonths: number;
  palmettoTotalUsd: number;
  tier: VerdictTier;
}

export function CostChart({ result, leaseMonths, palmettoTotalUsd, tier }: Props) {
  const [mode, setMode] = useState<Mode>('savings');
  const [hoverMonth, setHoverMonth] = useState<number | null>(null);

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
              borderWidth: 2.5,
              pointRadius: 0,
              pointHoverRadius: 0,
              tension: 0,
              fill: { target: 'origin', above: `${YES}26`, below: `${NO}26` },
            },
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
      layout: { padding: { right: 68, top: 6 } },
      onHover: (_event, elements) => setHoverMonth(elements.length ? elements[0].index : null),
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: {
          type: 'linear',
          min: 0,
          max: leaseMonths,
          grid: { display: false },
          border: { color: GRID },
          ticks: { color: MUTED, stepSize: 2, callback: (v) => `M${v}` },
        },
        y: {
          grace: mode === 'savings' ? '14%' : 0,
          ...(mode === 'cost' ? { min: 0 } : {}),
          border: { display: false },
          grid: {
            color: (ctx) => (mode === 'savings' && ctx.tick.value === 0 ? INK : GRID),
            lineWidth: (ctx) => (mode === 'savings' && ctx.tick.value === 0 ? 1.5 : 1),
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

        const last = series.labels.length - 1;
        if (mode === 'savings') {
          const endY = y.getPixelForValue(series.savings[last]);
          text(formatSignedUsd(series.savings[last]), x.getPixelForValue(leaseMonths) + 8, endY, series.savings[last] >= 0 ? YES : NO, 'left', 700);
          text(formatSignedUsd(series.savings[0]), x.getPixelForValue(0) + 8, y.getPixelForValue(series.savings[0]) + 16, NO, 'left', 700);
        } else {
          // End values are close on this scale: keep the labels at least 16px apart.
          const labels = [
            { name: 'Renovar', py: y.getPixelForValue(series.stay[last]), color: MUTED, weight: 600 },
            { name: 'Mudarse', py: y.getPixelForValue(series.move[last]), color: moveColor, weight: 700 },
          ].sort((a, b) => a.py - b.py);
          const overlap = 16 - (labels[1].py - labels[0].py);
          if (overlap > 0) {
            labels[0].py -= overlap / 2;
            labels[1].py += overlap / 2;
          }
          for (const label of labels) {
            text(label.name, x.getPixelForValue(leaseMonths) + 8, label.py, label.color, 'left', label.weight);
          }
        }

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
          const roomLeft = bx - area.left > 130;
          text(`Equilibrio · mes ${formatMonth(beMonth)}`, roomLeft ? bx - 10 : bx + 8, roomLeft ? by - 12 : by + 16, BRASS_INK, roomLeft ? 'right' : 'left', 700);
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
            ctx.strokeStyle = INK;
            ctx.stroke();
          }
        }
        ctx.restore();
      },
    };

    return { data: { datasets }, options, plugin };
  }, [mode, series, leaseMonths, beMonth, hasBreakEven, palmettoTotalUsd, moveColor]);

  const month = Math.min(hoverMonth ?? leaseMonths, leaseMonths);
  const saved = series.savings[month];

  const note = !Number.isFinite(beMonth)
    ? 'Con estos números no recuperas el gasto: mudarte cuesta más al mes que renovar.'
    : beMonth > leaseMonths
      ? `Recuperas el gasto en el mes ${formatMonth(beMonth)}, después de terminar el plazo (${leaseMonths}).`
      : null;

  const summary = `Ahorro acumulado a ${leaseMonths} meses: ${formatSignedUsd(series.savings[leaseMonths])}. ${
    hasBreakEven ? `Equilibrio en el mes ${formatMonth(beMonth)}.` : 'Sin equilibrio dentro del plazo.'
  }`;

  return (
    <section aria-labelledby="chart-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="chart-title" className="font-display text-lg font-semibold tracking-tight">
            {mode === 'savings' ? 'Ahorro acumulado' : 'Costo acumulado'}
          </h2>
          <p className="text-[13px] text-muted">
            {mode === 'savings' ? 'Lo que llevas ganado o perdido por mudarte, mes a mes' : 'Palmetto Place vs. mudarse'}
          </p>
        </div>
        <div role="group" aria-label="Vista del gráfico" className="flex shrink-0 rounded-lg bg-surface-2 p-0.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`min-h-10 rounded-md px-3 text-sm font-medium transition-colors ${
                mode === m.id ? 'bg-fg text-white' : 'text-muted hover:text-fg'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4" aria-live="off">
        <div>
          <dt className="text-muted">Mes</dt>
          <dd className="mt-0.5 font-medium tabular-nums">{month} de {leaseMonths}</dd>
        </div>
        <div>
          <dt className="text-muted">Renovar acumulado</dt>
          <dd className="mt-0.5 font-medium tabular-nums">{formatUsd(series.stay[month])}</dd>
        </div>
        <div>
          <dt className="text-muted">Mudarse acumulado</dt>
          <dd className="mt-0.5 font-medium tabular-nums">{formatUsd(series.move[month])}</dd>
        </div>
        <div>
          <dt className="text-muted">Ahorro acumulado</dt>
          <dd className={`mt-0.5 font-semibold tabular-nums ${saved >= 0 ? 'text-yes' : 'text-no'}`}>{formatSignedUsd(saved)}</dd>
        </div>
      </dl>

      <div className="mt-3 h-[220px] min-h-[220px] touch-pan-y sm:h-[280px] sm:min-h-[280px]" role="img" aria-label={summary}>
        <Line key={mode} data={data} options={options} plugins={[plugin]} />
      </div>
      {note && <p className="mt-2 text-[13px] text-muted">{note}</p>}
    </section>
  );
}
