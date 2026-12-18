'use client';

import { useEffect, useId, useRef } from 'react';
import { useI18n } from '@/shared/i18n';

export const clamp = (value: number, max: number, min = 0) => Math.min(max, Math.max(min, value));

export const labelClass = 'text-[13px] font-medium text-fg';

export function Stepper({ label, hint, value, max, step, min = 0, onChange }: { label: string; hint?: string; value: number; max: number; step: number; min?: number; onChange: (v: number) => void }) {
  const id = useId();
  const { t } = useI18n();
  // Rapid taps can fire before React re-renders, so steps build on the last value emitted, not the stale prop.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  const set = (next: number) => {
    const clamped = clamp(Math.round(next * 100) / 100, max, min);
    latest.current = clamped;
    onChange(clamped);
  };
  const stepBtn = 'grid h-11 w-11 shrink-0 place-items-center text-lg leading-none text-muted transition-colors hover:text-fg disabled:opacity-40 disabled:hover:text-muted';
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className={labelClass}>
          {label}
        </label>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </div>
      <div className="field mt-1.5 flex items-center">
        <button type="button" className={stepBtn} aria-label={t.stepper.decrease(label)} disabled={value <= min} onClick={() => set(latest.current - step)}>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M2 6h8" />
          </svg>
        </button>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step="any"
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => set(e.target.valueAsNumber || min)}
          className="h-11 min-w-0 flex-1 bg-transparent text-center text-base font-medium text-fg outline-none"
        />
        <button type="button" className={stepBtn} aria-label={t.stepper.increase(label)} disabled={value >= max} onClick={() => set(latest.current + step)}>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M2 6h8M6 2v8" />
          </svg>
        </button>
      </div>
    </div>
  );
}
