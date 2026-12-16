'use client';

import { CategoryScale, Chart as ChartJS, Filler, Legend, LineElement, LinearScale, PointElement, Tooltip, type ChartOptions } from 'chart.js';
import { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import type { CalculatorResult } from '@/lib/calculator';
import { formatUsd } from '@/lib/format';
import { buildCostSeries } from '@/lib/series';
import { GRID, MUTED, TONE_COLOR } from '@/lib/theme';
import type { VerdictTier } from '@/lib/verdict';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

interface Props {
  result: CalculatorResult;
  leaseMonths: number;
  palmettoTotalUsd: number;
  tier: VerdictTier;
}

export function CostChart({ result, leaseMonths, palmettoTotalUsd, tier }: Props) {
  const series = useMemo(() => buildCostSeries(result, leaseMonths, palmettoTotalUsd), [result, leaseMonths, palmettoTotalUsd]);
  const moveColor = TONE_COLOR[tier];

  const data = {
    labels: series.labels.map((m) => `M${m}`),
    datasets: [
      { label: 'Renovar Palmetto', data: series.stay, borderColor: MUTED, borderDash: [6, 4], borderWidth: 2, pointRadius: 0, tension: 0 },
      { label: 'Mudarse', data: series.move, borderColor: moveColor, backgroundColor: `${moveColor}1f`, fill: true, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 5, tension: 0.15 },
    ],
  };

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    animation: typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 250 },
    plugins: {
      legend: { position: 'bottom', labels: { boxWidth: 24, boxHeight: 2, font: { size: 12 }, color: MUTED } },
      tooltip: { backgroundColor: '#ffffff', borderColor: '#c5cad3', borderWidth: 1, titleColor: '#0e1217', bodyColor: '#0e1217', padding: 10, callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatUsd(Number(ctx.parsed.y))}` } },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: MUTED, maxTicksLimit: 8 }, border: { color: GRID } },
      y: { grid: { color: GRID }, border: { display: false }, ticks: { color: MUTED, callback: (v) => formatUsd(Number(v)) } },
    },
  };

  return (
    <section aria-labelledby="chart-title">
      <h2 id="chart-title" className="font-display text-lg font-semibold tracking-tight">
        Costo acumulado
      </h2>
      <p className="text-[13px] text-muted">Palmetto Place vs. mudarse</p>
      <div className="mt-3 h-[205px] min-h-[205px] sm:h-[235px] sm:min-h-[235px]" role="img" aria-label={`Gráfico de costo acumulado a ${leaseMonths} meses. Equilibrio en el mes ${Number.isFinite(result.beMonth) ? result.beMonth.toFixed(1) : 'nunca'}.`}>
        <Line data={data} options={options} />
      </div>
    </section>
  );
}
