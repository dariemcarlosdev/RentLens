'use client';

import { useId, useState } from 'react';
import { formatSignedUsd } from '@/shared/format';
import { useI18n } from '@/shared/i18n';
import type { ScenarioOverlay } from '@/features/comparison/overlays';
import { INK, OVERLAY_STYLES } from '@/features/comparison/theme';

export const MAX_OVERLAYS = OVERLAY_STYLES.length;
const SEARCH_THRESHOLD = 6;

interface Props {
  overlays: ScenarioOverlay[];
  /** Selected scenario id -> color slot, so a line keeps its color while others come and go. */
  picks: Record<string, number>;
  onToggle: (id: string) => void;
  onClear: () => void;
  /** Savings of a scenario at the hovered month; shown in its legend chip. */
  valueAt?: (overlay: ScenarioOverlay) => string | undefined;
}

/** Line sample that ties a legend entry to its line by color and dash pattern. */
export function Swatch({ color, dash }: { color: string; dash: number[] }) {
  return (
    <svg aria-hidden width="22" height="8" className="shrink-0">
      <line x1="1" y1="4" x2="21" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dash.join(' ')} />
    </svg>
  );
}

/** Pick which saved scenarios are drawn over the savings line. Scales to many scenarios. */
export function ScenarioPicker({ overlays, picks, onToggle, onClear, valueAt }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const panelId = useId();

  const selected = overlays.filter((overlay) => overlay.id in picks);
  const full = selected.length >= MAX_OVERLAYS;
  const needle = query.trim().toLowerCase();
  // Best monthly net first (same metric as the scenario dropdown): with many scenarios the useful ones are at the top.
  const ranked = [...overlays].sort((a, b) => b.netMonthlyUsd - a.netMonthlyUsd);
  const visible = needle ? ranked.filter((overlay) => overlay.name.toLowerCase().includes(needle)) : ranked;
  // Real apartments first, target rents (Ideal, Límite) apart; headings only when both groups are listed.
  const sections = [
    { key: 'properties', label: t.picker.properties, items: visible.filter((overlay) => !overlay.isReference) },
    { key: 'references', label: t.picker.references, items: visible.filter((overlay) => overlay.isReference) },
  ].filter((section) => section.items.length > 0);

  // A single candidate needs no list: one toggle says it all.
  if (overlays.length === 1) {
    const [only] = overlays;
    const on = only.id in picks;
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={on}
          onClick={() => onToggle(only.id)}
          className={`flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors ${
            on ? 'border-transparent bg-surface-2' : 'border-line bg-surface hover:border-line-strong'
          }`}
        >
          {on && <Swatch {...OVERLAY_STYLES[picks[only.id]]} />}
          {on ? only.name : t.picker.compareWith(only.name)}
          {on && valueAt && (
            <span className="tabular-nums" style={{ color: OVERLAY_STYLES[picks[only.id]].color }}>
              {valueAt(only) ?? '—'}
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-10 items-center gap-2 whitespace-nowrap rounded-md border border-line bg-surface px-3 text-sm font-medium text-fg transition-colors hover:border-line-strong"
        >
          {selected.length === 0 ? (
            <>
              <span className="sm:hidden">{t.picker.compareShort}</span>
              <span className="hidden sm:inline">{t.picker.compareLong}</span>
            </>
          ) : (
            t.picker.compare
          )}
          <span className="tabular-nums text-muted">
            {selected.length === 0 ? t.picker.saved(overlays.length) : `${selected.length}/${MAX_OVERLAYS}`}
          </span>
          <svg
            aria-hidden
            width="12"
            height="12"
            viewBox="0 0 12 12"
            className={`text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          >
            <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {!open && selected.length > 0 && (
          <span className="flex min-h-10 items-center gap-2 rounded-md bg-surface-2 px-3 text-sm font-medium">
            <svg aria-hidden width="22" height="8" className="shrink-0">
              <line x1="1" y1="4" x2="21" y2="4" stroke={INK} strokeWidth="3" />
            </svg>
            {t.picker.current}
          </span>
        )}
        {!open && selected.map((overlay) => (
          <span
            key={overlay.id}
            className="flex min-h-10 items-center gap-2 rounded-md bg-surface-2 pl-3 text-sm font-medium"
          >
            <Swatch {...OVERLAY_STYLES[picks[overlay.id]]} />
            {overlay.name}
            {valueAt && (
              <span className="tabular-nums" style={{ color: OVERLAY_STYLES[picks[overlay.id]].color }}>
                {valueAt(overlay) ?? '—'}
              </span>
            )}
            <button
              type="button"
              onClick={() => onToggle(overlay.id)}
              aria-label={t.picker.remove(overlay.name)}
              className="flex size-10 items-center justify-center text-muted hover:text-fg"
            >
              <svg aria-hidden width="10" height="10" viewBox="0 0 10 10">
                <path d="M1.5 1.5 8.5 8.5M8.5 1.5 1.5 8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </span>
        ))}
      </div>

      {open && (
        <div id={panelId} className="mt-2 rounded-md border border-line-strong bg-surface">
          {overlays.length > SEARCH_THRESHOLD && (
            <div className="border-b border-line p-2">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.picker.search}
                aria-label={t.picker.search}
                className="min-h-10 w-full rounded-md border border-line bg-surface px-3 text-base"
              />
            </div>
          )}

          <div className="max-h-64 overflow-y-auto">
            {sections.map((section) => (
            <div key={section.key} className="border-b border-line last:border-b-0">
            {sections.length > 1 && (
              <p className="bg-surface-2 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-muted">{section.label}</p>
            )}
            <ul aria-label={section.label} className="divide-y divide-line">
            {section.items.map((overlay) => {
              const checked = overlay.id in picks;
              const blocked = full && !checked;
              return (
                <li key={overlay.id}>
                  <label
                    className={`flex min-h-11 items-center gap-3 px-3 text-sm ${
                      blocked ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-surface-2'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={blocked}
                      onChange={() => onToggle(overlay.id)}
                      className="size-4 shrink-0 accent-fg"
                    />
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="truncate font-medium">{overlay.name}</span>
                      {checked && <Swatch {...OVERLAY_STYLES[picks[overlay.id]]} />}
                    </span>
                    <span className="shrink-0 tabular-nums text-muted">
                      {t.picker.rowMeta(formatSignedUsd(overlay.netMonthlyUsd), overlay.leaseMonths)}
                    </span>
                  </label>
                </li>
              );
            })}
            </ul>
            </div>
            ))}
            {visible.length === 0 && <p className="px-3 py-3 text-sm text-muted">{t.picker.noMatch(query)}</p>}
          </div>

          <div className="flex min-h-11 items-center justify-between gap-3 border-t border-line px-3 text-[13px] text-muted">
            <span>{full ? t.picker.full(MAX_OVERLAYS) : t.picker.sorted}</span>
            {selected.length > 0 && (
              <button type="button" onClick={onClear} className="min-h-10 shrink-0 font-medium text-fg underline underline-offset-2">
                {t.picker.clear}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
