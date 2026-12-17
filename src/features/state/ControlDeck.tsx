'use client';

import { useId } from 'react';
import { clamp, labelClass, Stepper } from '@/shared/ui/Stepper';
import { ALLOWED_TERMS, getOverlapDays } from '@/features/calculation/calculator';
import { formatRentPerSqft } from '@/shared/format';
import type { CalculatorState } from '@/features/state/schema';

type NumericKey = 'baseRentUsd' | 'freeMonths' | 'addMonthlyFeesUsd' | 'moveInFeesUsd' | 'appFeeUsd' | 'adminFeeUsd' | 'physicalMoveUsd';

interface Props {
  state: CalculatorState;
  onChange: (patch: Partial<CalculatorState>) => void;
}

const FIELDS: { key: NumericKey; label: string; max: number; step: number; hint?: string }[] = [
  { key: 'baseRentUsd', label: 'Renta base', max: 10000, step: 5, hint: 'USD / mes' },
  { key: 'freeMonths', label: 'Meses gratis', max: 6, step: 0.5, hint: 'meses' },
  { key: 'addMonthlyFeesUsd', label: 'Cargos extra', max: 2000, step: 5, hint: 'USD / mes' },
  { key: 'moveInFeesUsd', label: 'Move-in / depósito', max: 5000, step: 5 },
  { key: 'appFeeUsd', label: 'Application fee', max: 1000, step: 1 },
  { key: 'adminFeeUsd', label: 'Admin fee', max: 2000, step: 5 },
  { key: 'physicalMoveUsd', label: 'Mudanza física', max: 5000, step: 25 },
];

const PROP_INFO = {
  complex: {
    label: 'Complejo',
    title: 'Complejo residencial',
    rows: [
      ['Alquila', 'empresa administradora (ej. Cortland, Casa Vera, Amelia)'],
      ['Al entrar', '1.er mes + depósito reducido (≈ $300–$500 según crédito)'],
      ['Move-in fee', 'funciona como depósito reembolsable al salir'],
      ['Promociones', 'frecuentes (4–6 semanas o 1 mes gratis)'],
      ['Aprobación', 'rápida (24–72 horas)'],
    ],
  },
  condo: {
    label: 'Condominio',
    title: 'Condominio (HOA / dueño)',
    rows: [
      ['Alquila', 'propietario individual sujeto a una asociación (HOA)'],
      ['Al entrar', '3 meses (1.er mes + último mes + 1 mes de depósito)'],
      ['Move-in fee', 'tarifa de asociación/HOA no reembolsable'],
      ['Promociones', 'raras (precio directo mensual)'],
      ['Aprobación', 'más lenta (1–3 semanas, comité de HOA)'],
    ],
  },
} as const;

function formatIsoDate(iso: string) {
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

interface SwitchRowProps {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
}

function SwitchRow({ id, label, hint, checked, onToggle }: SwitchRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-describedby={`${id}-hint`}
      onClick={onToggle}
      className="mt-3 flex w-full items-center justify-between gap-4 rounded-lg bg-surface-2 px-3 py-2.5 text-left"
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        <span id={`${id}-hint`} className="mt-0.5 block text-xs leading-snug text-muted">
          {hint}
        </span>
      </span>
      <span aria-hidden="true" className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-150 ${checked ? 'bg-accent' : 'bg-line-strong'}`}>
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
      </span>
    </button>
  );
}

export function ControlDeck({ state, onChange }: Props) {
  const dateId = useId();
  const typeId = useId();
  const sqftId = useId();
  const overlap = getOverlapDays(state.moveInDate, state.palmettoLeaseEndDate, {
    paysDoubleRent: state.paysDoubleRent,
    prorateEntryMonth: state.prorateEntryMonth,
  });
  const leaseEnd = formatIsoDate(state.palmettoLeaseEndDate);
  const perSqft = formatRentPerSqft(state.baseRentUsd, state.sqft);
  const palmettoPerSqft = formatRentPerSqft(state.palmettoRenewalUsd, state.palmettoSqft);
  const seg = (active: boolean) =>
    `h-9 flex-1 rounded-md px-2 text-sm font-medium transition-colors ${active ? 'bg-accent text-white' : 'text-muted hover:text-fg'}`;
  const group = 'mt-1.5 flex gap-0.5 rounded-lg bg-surface-2 p-1';

  return (
    <section aria-labelledby="deck-title">
      <h2 id="deck-title" className="font-display text-lg font-semibold tracking-tight">
        Desglose de entrada
      </h2>

      <div className="mt-4 grid gap-5">
        <fieldset>
          <legend className={labelClass}>Tipo de propiedad</legend>
          <div role="radiogroup" aria-label="Tipo de propiedad" className={`${group} relative`}>
            {(['complex', 'condo'] as const).map((type) => {
              const info = PROP_INFO[type];
              const tipId = `${typeId}-${type}`;
              return (
                <div key={type} className="group/seg flex flex-1">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={state.propType === type}
                    aria-describedby={tipId}
                    className={seg(state.propType === type)}
                    onClick={() => onChange({ propType: type })}
                  >
                    {info.label}
                  </button>
                  <div
                    id={tipId}
                    role="tooltip"
                    className="pointer-events-none invisible absolute left-0 top-full z-20 mt-2 w-full rounded-lg bg-fg p-3 text-[13px] leading-snug text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover/seg:visible group-hover/seg:opacity-100 group-focus-within/seg:visible group-focus-within/seg:opacity-100"
                  >
                    <p className="font-medium">{info.title}</p>
                    <dl className="mt-1.5 space-y-1">
                      {info.rows.map(([term, detail]) => (
                        <div key={term}>
                          <dt className="inline font-medium">{term}: </dt>
                          <dd className="inline text-white/75">{detail}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className={labelClass}>Plazo del contrato</legend>
          <div role="radiogroup" aria-label="Plazo del contrato en meses" className={group}>
            {ALLOWED_TERMS.map((term) => (
              <button key={term} type="button" role="radio" aria-checked={state.leaseMonths === term} className={seg(state.leaseMonths === term)} onClick={() => onChange({ leaseMonths: term })}>
                {term}m
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor={dateId} className={labelClass}>
              Fecha de entrada
            </label>
            <span aria-live="polite" className={`rounded-full px-2 py-0.5 text-xs font-medium ${overlap > 0 ? 'bg-marginal-wash text-marginal' : 'bg-yes-wash text-yes'}`}>
              {overlap > 0 ? `${overlap}d ${state.paysDoubleRent ? 'doble' : 'prorrata'}` : '0d'}
            </span>
          </div>
          <input
            id={dateId}
            type="date"
            value={state.moveInDate}
            onChange={(e) => e.target.value && onChange({ moveInDate: e.target.value })}
            className="field date-field mt-1.5 h-11 w-full px-3 text-fg outline-none"
          />
          <SwitchRow
            id={`${dateId}-double`}
            label="Doble renta en el traslape"
            checked={state.paysDoubleRent}
            onToggle={() => onChange({ paysDoubleRent: !state.paysDoubleRent })}
            hint={
              state.paysDoubleRent
                ? `${state.palmettoName} sigue cobrando hasta el ${leaseEnd}: cada día de traslape es renta doble.`
                : 'Dejo mi unidad actual al entrar (mismo complejo): no hay renta doble.'
            }
          />
          <SwitchRow
            id={`${dateId}-prorate`}
            label="Prorratear el mes de entrada"
            checked={state.prorateEntryMonth}
            onToggle={() => onChange({ prorateEntryMonth: !state.prorateEntryMonth })}
            hint={
              state.prorateEntryMonth
                ? 'La nueva unidad cobra los días que faltan del mes de entrada.'
                : 'La nueva unidad empieza a cobrar el día 1 del mes siguiente.'
            }
          />
        </div>

        <fieldset>
          <legend className={labelClass}>Unidad</legend>
          <div className="mt-1.5">
            <div className="flex items-baseline justify-between">
              <label htmlFor={sqftId} className="text-xs text-muted">
                Tamaño
              </label>
              <span className="text-xs text-muted">sqft</span>
            </div>
            <input
              id={sqftId}
              type="number"
              inputMode="numeric"
              min={1}
              max={5000}
              step={10}
              placeholder="Sin dato"
              value={state.sqft ?? ''}
              onChange={(e) => {
                const raw = e.target.valueAsNumber;
                onChange({ sqft: Number.isFinite(raw) ? clamp(Math.round(raw), 5000, 1) : null });
              }}
              className="field mt-1 h-11 w-full px-3 text-fg outline-none"
            />
            <p className="mt-1 text-xs text-muted">
              {perSqft ?? '—'} · {state.palmettoName} {palmettoPerSqft ?? '—'} ({state.palmettoSqft} sqft)
            </p>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Stepper label="Camas" max={6} step={1} value={state.beds} onChange={(v) => onChange({ beds: Math.round(v) })} />
            <Stepper label="Baños" min={0.5} max={6} step={0.5} value={state.baths} onChange={(v) => onChange({ baths: v })} />
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {FIELDS.map((f) => (
            <Stepper key={f.key} label={f.label} hint={f.hint} max={f.max} step={f.step} value={state[f.key]} onChange={(v) => onChange({ [f.key]: v })} />
          ))}
        </div>
      </div>
    </section>
  );
}
