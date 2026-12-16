'use client';

import { useEffect, useId, useRef } from 'react';
import { getPalmettoTotal, PALMETTO_RENEWAL, PALMETTO_UTILITIES } from '@/lib/calculator';
import { formatUsd } from '@/lib/format';
import type { Baseline } from '@/lib/schemas';
import { Stepper } from './ControlDeck';

interface Props {
  open: boolean;
  baseline: Baseline;
  onChange: (patch: Partial<Baseline>) => void;
  onClose: () => void;
}

export function PalmettoSettings({ open, baseline, onChange, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { palmettoRenewalUsd, palmettoUtilitiesUsd } = baseline;
  const total = getPalmettoTotal(palmettoRenewalUsd, palmettoUtilitiesUsd);
  const isDefault = palmettoRenewalUsd === PALMETTO_RENEWAL && palmettoUtilitiesUsd === PALMETTO_UTILITIES;

  // Native <dialog> gives focus trap, Esc to close and focus restore for free.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-line bg-surface p-0 text-fg shadow-xl backdrop:bg-black/40"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="font-display text-lg font-semibold tracking-tight">
              Palmetto Place
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">Costo mensual de renovar, la base contra la que se compara la mudanza.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar configuración" className="btn grid h-11 w-11 shrink-0 place-items-center">
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <path d="M3 3l8 8M11 3l-8 8" />
            </svg>
          </button>
        </div>

        <div className="mt-5 grid gap-5">
          <Stepper
            label="Nueva renovación"
            hint="USD / mes"
            max={10000}
            step={5}
            value={palmettoRenewalUsd}
            onChange={(v) => onChange({ palmettoRenewalUsd: v })}
          />
          <Stepper
            label="Utilities"
            hint="USD / mes"
            max={2000}
            step={5}
            value={palmettoUtilitiesUsd}
            onChange={(v) => onChange({ palmettoUtilitiesUsd: v })}
          />
          <Stepper
            label="Tamaño"
            hint="sqft"
            min={1}
            max={5000}
            step={10}
            value={baseline.palmettoSqft}
            onChange={(v) => onChange({ palmettoSqft: Math.round(v) })}
          />
        </div>

        <div className="mt-5 flex items-baseline justify-between gap-4 rounded-lg bg-surface-2 px-4 py-3">
          <span className="text-sm text-muted">Total todo incluido</span>
          <span aria-live="polite" className="font-display text-lg font-semibold tabular-nums">
            {formatUsd(total)}/mes
          </span>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            disabled={isDefault}
            onClick={() => onChange({ palmettoRenewalUsd: PALMETTO_RENEWAL, palmettoUtilitiesUsd: PALMETTO_UTILITIES })}
            className="btn min-h-11 flex-1 px-4 text-sm font-medium disabled:opacity-40"
          >
            Restablecer
          </button>
          <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-lg bg-accent px-4 text-sm font-medium text-white">
            Listo
          </button>
        </div>
      </div>
    </dialog>
  );
}
