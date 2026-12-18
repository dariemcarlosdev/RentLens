'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  DEFAULT_PROPERTY_NAME,
  getPalmettoTotal,
  PALMETTO_LEASE_END,
  PALMETTO_REFUND,
  PALMETTO_RENEWAL,
  PALMETTO_UTILITIES,
} from '@/features/calculation/calculator';
import { formatUsd } from '@/shared/format';
import { MAX_NAME_LENGTH } from '@/shared/validation';
import type { Baseline } from './schema';
import { Stepper } from '@/shared/ui/Stepper';
import { useI18n } from '@/shared/i18n';

interface Props {
  open: boolean;
  baseline: Baseline;
  onChange: (patch: Partial<Baseline>) => void;
  onClose: () => void;
}

export function PalmettoSettings({ open, baseline, onChange, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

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
      {/* Mounted only while open so the name draft always starts from the saved value. */}
      {open && <SettingsForm titleId={titleId} baseline={baseline} onChange={onChange} onClose={onClose} />}
    </dialog>
  );
}

interface FormProps {
  titleId: string;
  baseline: Baseline;
  onChange: (patch: Partial<Baseline>) => void;
  onClose: () => void;
}

function SettingsForm({ titleId, baseline, onChange, onClose }: FormProps) {
  const { t } = useI18n();
  const nameId = useId();
  const errorId = useId();
  const leaseEndId = useId();
  const { palmettoName, palmettoRenewalUsd, palmettoUtilitiesUsd, palmettoRefundUsd, palmettoLeaseEndDate } = baseline;
  // The draft may be momentarily invalid (empty); only valid names reach the saved state.
  const [draft, setDraft] = useState(palmettoName);
  const nameMissing = draft.trim().length === 0;
  const total = getPalmettoTotal(palmettoRenewalUsd, palmettoUtilitiesUsd);
  const isDefault =
    palmettoName === DEFAULT_PROPERTY_NAME &&
    palmettoRenewalUsd === PALMETTO_RENEWAL &&
    palmettoUtilitiesUsd === PALMETTO_UTILITIES &&
    palmettoRefundUsd === PALMETTO_REFUND &&
    palmettoLeaseEndDate === PALMETTO_LEASE_END;

  function editName(value: string) {
    setDraft(value);
    const trimmed = value.trim();
    if (trimmed) onChange({ palmettoName: trimmed });
  }

  function reset() {
    setDraft(DEFAULT_PROPERTY_NAME);
    onChange({
      palmettoName: DEFAULT_PROPERTY_NAME,
      palmettoRenewalUsd: PALMETTO_RENEWAL,
      palmettoUtilitiesUsd: PALMETTO_UTILITIES,
      palmettoRefundUsd: PALMETTO_REFUND,
      palmettoLeaseEndDate: PALMETTO_LEASE_END,
    });
  }

  return (
    <form
      className="p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!nameMissing) onClose();
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id={titleId} className="font-display text-lg font-semibold tracking-tight">
            {t.settings.title}
          </h2>
          <p className="mt-0.5 text-[13px] text-muted">{t.settings.subtitle}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t.settings.close} className="btn grid h-11 w-11 shrink-0 place-items-center">
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
            <path d="M3 3l8 8M11 3l-8 8" />
          </svg>
        </button>
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={nameId} className="text-[13px] font-medium text-fg">
            {t.settings.name}
          </label>
          <span className="text-xs tabular-nums text-muted" aria-hidden="true">
            {draft.length}/{MAX_NAME_LENGTH}
          </span>
        </div>
        <div className="field mt-1.5 flex" data-invalid={nameMissing || undefined}>
          <input
            id={nameId}
            type="text"
            value={draft}
            maxLength={MAX_NAME_LENGTH}
            autoComplete="off"
            enterKeyHint="done"
            placeholder={DEFAULT_PROPERTY_NAME}
            aria-invalid={nameMissing}
            aria-describedby={nameMissing ? errorId : undefined}
            onChange={(e) => editName(e.target.value)}
            className="h-11 min-w-0 flex-1 bg-transparent px-3 text-base font-medium text-fg outline-none placeholder:font-normal placeholder:text-muted"
          />
        </div>
        <p id={errorId} role="alert" className="mt-1.5 min-h-4 text-xs text-no">
          {nameMissing ? t.settings.nameMissing : ''}
        </p>
      </div>

      <div className="mt-3 grid gap-5 border-t border-line pt-5">
        <Stepper
          label={t.settings.renewal}
          hint={t.deck.usdPerMonth}
          max={10000}
          step={5}
          value={palmettoRenewalUsd}
          onChange={(v) => onChange({ palmettoRenewalUsd: v })}
        />
        <Stepper
          label={t.settings.utilities}
          hint={t.deck.usdPerMonth}
          max={2000}
          step={5}
          value={palmettoUtilitiesUsd}
          onChange={(v) => onChange({ palmettoUtilitiesUsd: v })}
        />
        <Stepper
          label={t.settings.refund}
          hint={t.settings.refundHint}
          max={5000}
          step={50}
          value={palmettoRefundUsd}
          onChange={(v) => onChange({ palmettoRefundUsd: v })}
        />
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={leaseEndId} className="text-[13px] font-medium text-fg">
              {t.settings.leaseEnd}
            </label>
            <span className="text-xs text-muted">{t.settings.leaseEndHint}</span>
          </div>
          <input
            id={leaseEndId}
            type="date"
            value={palmettoLeaseEndDate}
            onChange={(e) => e.target.value && onChange({ palmettoLeaseEndDate: e.target.value })}
            className="field date-field mt-1.5 h-11 w-full px-3 text-fg outline-none"
          />
        </div>
        <Stepper
          label={t.settings.size}
          hint="sqft"
          min={1}
          max={5000}
          step={10}
          value={baseline.palmettoSqft}
          onChange={(v) => onChange({ palmettoSqft: Math.round(v) })}
        />
      </div>

      <div className="mt-5 flex items-baseline justify-between gap-4 rounded-lg bg-surface-2 px-4 py-3">
        <span className="text-sm text-muted">{t.settings.total}</span>
        <span aria-live="polite" className="font-display text-lg font-semibold tabular-nums">
          {formatUsd(total)}{t.settings.perMonth}
        </span>
      </div>

      <div className="mt-5 flex gap-2">
        <button type="button" disabled={isDefault} onClick={reset} className="btn min-h-11 flex-1 px-4 text-sm font-medium disabled:opacity-40">
          {t.settings.reset}
        </button>
        <button
          type="submit"
          disabled={nameMissing}
          className="min-h-11 flex-1 rounded-lg bg-accent px-4 text-sm font-medium text-white disabled:opacity-40"
        >
          {t.settings.done}
        </button>
      </div>
    </form>
  );
}
