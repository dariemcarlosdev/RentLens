'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { formatSignedUsd, formatUsd } from '@/shared/format';
import { rankScenarios } from '@/features/scenarios/ranking';
import { scenarioFieldsSchema, type Scenario, type ScenarioFields } from '@/features/scenarios/schema';
import { DEFAULT_STATE, type CalculatorState } from '@/features/state/schema';
import type { VerdictTier } from '@/features/verdict/verdict';

interface Props {
  scenarios: Scenario[];
  activeId: string | null;
  /** Current calculator values, used to detect unsaved changes. */
  state: CalculatorState;
  busy: boolean;
  onSelect: (scenario: Scenario) => void;
  /** Puts back the values (and active scenario) that were on screen before a switch. */
  onRestore: (state: CalculatorState, activeId: string | null) => void;
  onSaveNew: (name: string, isReference: boolean) => void;
  onUpdate: () => void;
  /** Detaches from the active scenario and resets the inputs to the defaults. */
  onNewDraft: () => void;
  onEdit: (id: string, patch: { name?: string; isReference?: boolean }) => void;
  onDelete: (id: string) => void;
}

interface UndoEntry {
  name: string;
  state: CalculatorState;
  activeId: string | null;
}

// Palmetto baseline is global, so it is excluded when comparing against a saved scenario.
const STATE_KEYS = Object.keys(scenarioFieldsSchema.shape) as (keyof ScenarioFields)[];
const UNDO_MS = 5000;

const TONE_DOT: Record<VerdictTier, string> = { yes: 'bg-yes', marginal: 'bg-marginal', no: 'bg-no' };
const TONE_LABEL: Record<VerdictTier, string> = {
  yes: 'Compensa mudarse',
  marginal: 'No compensa solo por dinero',
  no: 'No compensa',
};

export function sameState(a: ScenarioFields, b: ScenarioFields): boolean {
  return STATE_KEYS.every((key) => a[key] === b[key]);
}

function Icon({ children, className = 'h-4 w-4' }: { children: React.ReactNode; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

const action = 'btn h-11 px-4 text-sm font-medium';

export function ScenarioManager({ scenarios, activeId, state, busy, onSelect, onRestore, onSaveNew, onUpdate, onNewDraft, onEdit, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [saveAsReference, setSaveAsReference] = useState(false);
  const [renameReference, setRenameReference] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [undo, setUndo] = useState<UndoEntry | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);

  const { palmettoRenewalUsd, palmettoUtilitiesUsd, palmettoSqft, palmettoLeaseEndDate } = state;
  const active = scenarios.find((s) => s.id === activeId) ?? null;
  const dirty = active !== null && !sameState(state, active);

  // Depends only on saved scenarios + the global baseline, so rows never reshuffle while editing on-screen values.
  const ranking = useMemo(
    () => rankScenarios(scenarios, { palmettoRenewalUsd, palmettoUtilitiesUsd, palmettoSqft, palmettoLeaseEndDate }),
    [scenarios, palmettoRenewalUsd, palmettoUtilitiesUsd, palmettoSqft, palmettoLeaseEndDate],
  );
  const sections = [
    { key: 'properties', label: 'Propiedades', rows: ranking.properties },
    { key: 'references', label: 'Referencias', rows: ranking.references },
  ].filter((section) => section.rows.length > 0);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const target = panel?.querySelector<HTMLElement>('[data-active="true"]') ?? panel?.querySelector<HTMLElement>('[data-row]') ?? panel;
    target?.focus();
  }, [open]);

  const close = (returnFocus = true) => {
    setOpen(false);
    setConfirmId(null);
    setRenamingId(null);
    if (returnFocus) triggerRef.current?.focus();
  };

  const startRename = (scenario: Scenario) => {
    setConfirmId(null);
    setRenameValue(scenario.name);
    setRenameReference(scenario.isReference);
    setRenamingId(scenario.id);
  };

  const commitRename = (scenario: Scenario) => {
    const trimmed = renameValue.trim();
    setRenamingId(null);
    const patch: { name?: string; isReference?: boolean } = {};
    if (trimmed && trimmed !== scenario.name) patch.name = trimmed;
    if (renameReference !== scenario.isReference) patch.isReference = renameReference;
    if (Object.keys(patch).length > 0) onEdit(scenario.id, patch);
  };

  const choose = (scenario: Scenario) => {
    if (!sameState(state, scenario)) {
      setUndo({ name: scenario.name, state, activeId });
    }
    onSelect(scenario);
    close();
  };

  const closeSave = () => {
    setSaving(false);
    saveRef.current?.focus();
  };

  const toggleSave = () => {
    if (saving) return closeSave();
    close(false);
    setSaving(true);
  };

  const saveNew = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onSaveNew(trimmed, saveAsReference);
    setName('');
    setSaveAsReference(false);
    // The new scenario becomes active and clean, which hides the save button, so focus goes to the trigger.
    setSaving(false);
    triggerRef.current?.focus();
  };

  const newDraft = () => {
    if (!sameState(state, DEFAULT_STATE)) setUndo({ name: 'Nuevo borrador', state, activeId });
    onNewDraft();
    close();
  };

  const update = () => {
    setSaving(false);
    onUpdate();
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[data-row]') ?? []);
    if (items.length === 0) return;
    event.preventDefault();
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === 'ArrowDown' ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
    items[next].focus();
  };

  return (
    <section aria-labelledby="scn-title">
      <h2 id="scn-title" className="font-display text-lg font-semibold tracking-tight">
        Escenarios
      </h2>

      <div className="mt-3 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <button
            ref={triggerRef}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => {
              if (open) return close(false);
              setSaving(false);
              setOpen(true);
            }}
            className="field flex h-11 w-full items-center justify-between gap-3 px-3 text-left text-sm text-fg"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className={`truncate ${active ? 'font-medium' : 'text-muted'}`}>{active ? active.name : scenarios.length > 0 ? 'Elegir escenario' : 'Sin escenarios guardados'}</span>
              {dirty && <span className="shrink-0 rounded-full bg-marginal-wash px-2 py-0.5 text-xs font-medium text-marginal">Sin guardar</span>}
            </span>
            <Icon className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`}>
              <path d="M4 6l4 4 4-4" />
            </Icon>
          </button>

          {open && (
            <>
              <div aria-hidden="true" className="fixed inset-0 z-30 bg-fg/40 sm:bg-transparent" onClick={() => close()} />
              <div
                ref={panelRef}
                tabIndex={-1}
                role="dialog"
                aria-label="Escenarios guardados"
                onKeyDown={onPanelKeyDown}
                className="fixed inset-x-0 bottom-0 z-40 max-h-[80dvh] overflow-y-auto rounded-t-2xl border border-line-strong bg-surface pb-[env(safe-area-inset-bottom)] shadow-lg sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-2 sm:max-h-[26rem] sm:w-[min(30rem,100%)] sm:rounded-xl sm:pb-0"
              >
                {scenarios.length === 0 ? (
                  <p className="px-4 py-5 text-sm text-muted">Sin escenarios. Guarda el actual para compararlo después.</p>
                ) : (
                  <div className="p-1.5">
                    {active && (
                      <button
                        type="button"
                        data-row
                        disabled={busy}
                        onClick={newDraft}
                        className="mb-1 flex min-h-11 w-full items-center gap-2 rounded-lg border-b border-line px-3 text-left text-sm font-medium transition-colors hover:bg-surface-2 disabled:opacity-40"
                      >
                        <Icon>
                          <path d="M8 3.5v9M3.5 8h9" />
                        </Icon>
                        Nuevo borrador
                      </button>
                    )}
                    {sections.map((section) => (
                  <div key={section.key}>
                    {sections.length > 1 && (
                      <p className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wider text-muted">{section.label}</p>
                    )}
                  <ul aria-label={section.label}>
                    {section.rows.map(({ scenario, tier, net }) => {
                      const isActive = scenario.id === activeId;
                      const confirming = confirmId === scenario.id;
                      const isBest = ranking.best?.scenario.id === scenario.id;
                      return (
                        <li key={scenario.id} className={`flex items-center gap-1 rounded-lg ${renamingId === scenario.id ? 'flex-wrap' : ''} ${isActive ? 'bg-surface-2' : ''}`}>
                          {renamingId === scenario.id ? (
                            <>
                              <label htmlFor="scn-rename" className="sr-only">
                                Nuevo nombre de {scenario.name}
                              </label>
                              <input
                                id="scn-rename"
                                autoFocus
                                value={renameValue}
                                maxLength={40}
                                onChange={(e) => setRenameValue(e.target.value)}
                                onFocus={(e) => e.currentTarget.select()}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    commitRename(scenario);
                                  } else if (e.key === 'Escape') {
                                    e.stopPropagation();
                                    setRenamingId(null);
                                  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                                    e.stopPropagation();
                                  }
                                }}
                                className="field ml-1 h-11 min-w-0 flex-1 px-3 text-fg outline-none"
                              />
                              <button
                                type="button"
                                disabled={busy || !renameValue.trim()}
                                onClick={() => commitRename(scenario)}
                                className="btn btn-primary h-11 shrink-0 px-3 text-sm font-medium"
                              >
                                Guardar
                              </button>
                              <button type="button" onClick={() => setRenamingId(null)} className="btn h-11 shrink-0 px-3 text-sm font-medium">
                                Cancelar
                              </button>
                              <label className="flex min-h-11 basis-full items-center gap-2 px-3 text-sm text-muted">
                                <input type="checkbox" checked={renameReference} onChange={(e) => setRenameReference(e.target.checked)} className="h-4 w-4" />
                                Es referencia (meta de renta, no un apartamento real)
                              </label>
                            </>
                          ) : confirming ? (
                            <>
                              <p className="min-w-0 flex-1 truncate px-3 text-sm">¿Eliminar «{scenario.name}»?</p>
                              <button
                                type="button"
                                data-row
                                disabled={busy}
                                onClick={() => {
                                  onDelete(scenario.id);
                                  setConfirmId(null);
                                }}
                                className="btn h-11 shrink-0 !border-no !bg-no px-3 text-sm font-medium !text-white"
                              >
                                Eliminar
                              </button>
                              <button type="button" data-row onClick={() => setConfirmId(null)} className="btn h-11 shrink-0 px-3 text-sm font-medium">
                                Cancelar
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                data-row
                                data-active={isActive}
                                aria-current={isActive ? 'true' : undefined}
                                onClick={() => choose(scenario)}
                                className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-surface-2"
                              >
                                <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${TONE_DOT[tier]}`} />
                                <span className="min-w-0 flex-1">
                                  <span className="flex items-baseline gap-2">
                                    <span className="min-w-0 truncate text-sm font-medium text-fg">{scenario.name}</span>
                                    <span className="shrink-0 text-xs tabular-nums text-muted">
                                      {scenario.beds}/{scenario.baths}
                                      {scenario.sqft ? ` · ${scenario.sqft} sqft` : ''}
                                    </span>
                                    {isBest && <span className="shrink-0 rounded-full bg-fg px-2 py-0.5 text-xs font-medium text-white">Mejor</span>}
                                  </span>
                                  <span className="block truncate text-[13px] tabular-nums text-muted">
                                    {scenario.propType === 'condo' ? 'Condo · ' : ''}
                                    {scenario.leaseMonths}m · {formatUsd(scenario.baseRentUsd)} · {formatSignedUsd(net)}/mes
                                    {isBest && ranking.best ? ` · ${formatSignedUsd(ranking.best.lead)} vs. siguiente` : ''}
                                    <span className="sr-only"> · {TONE_LABEL[tier]}</span>
                                  </span>
                                </span>
                                {isActive && (
                                  <Icon className="h-4 w-4 shrink-0 text-fg">
                                    <path d="M3.5 8.5l3 3 6-7" />
                                  </Icon>
                                )}
                              </button>
                              <button
                                type="button"
                                data-row
                                aria-label={`Renombrar ${scenario.name}`}
                                disabled={busy}
                                onClick={() => startRename(scenario)}
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-40"
                              >
                                <Icon>
                                  <path d="M10.5 3.5l2 2M3 13l.5-2.5 7-7 2 2-7 7L3 13z" />
                                </Icon>
                              </button>
                              <button
                                type="button"
                                data-row
                                aria-label={`Eliminar ${scenario.name}`}
                                disabled={busy}
                                onClick={() => {
                                  setRenamingId(null);
                                  setConfirmId(scenario.id);
                                }}
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-no disabled:opacity-40"
                              >
                                <Icon>
                                  <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8h5.8l.6-8" />
                                </Icon>
                              </button>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {dirty && (
          <button type="button" className={`${action} btn-primary shrink-0`} disabled={busy} onClick={update}>
            Actualizar
          </button>
        )}

        {/* A clean active scenario has nothing to save, so the button only exists for drafts and edits. */}
        {(!active || dirty) && (
          <button
            ref={saveRef}
            type="button"
            aria-expanded={saving}
            aria-controls="scn-save"
            aria-label={active ? 'Guardar como nuevo escenario' : undefined}
            title={active ? 'Guardar como nuevo' : undefined}
            disabled={busy}
            onClick={toggleSave}
            className={active ? 'btn flex h-11 w-11 shrink-0 items-center justify-center' : `${action} btn-primary shrink-0`}
          >
            {active ? (
              <Icon>
                <path d="M8 3.5v9M3.5 8h9" />
              </Icon>
            ) : (
              'Guardar'
            )}
          </button>
        )}
      </div>

      {saving && (
        <div
          id="scn-save"
          className="mt-2 flex flex-wrap gap-2 rounded-xl border border-line-strong bg-surface p-3"
          onKeyDown={(e) => {
            if (e.key !== 'Escape') return;
            e.stopPropagation();
            closeSave();
          }}
        >
          <label htmlFor="scn-name" className="sr-only">
            Nombre del escenario
          </label>
          <input
            id="scn-name"
            autoFocus
            value={name}
            maxLength={40}
            placeholder="Nombre del escenario"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              saveNew();
            }}
            className="field h-11 min-w-0 flex-1 px-3 text-fg outline-none placeholder:text-muted"
          />
          <button type="button" className={`${action} btn-primary`} disabled={busy || !name.trim()} onClick={saveNew}>
            Guardar
          </button>
          <button type="button" className={action} onClick={closeSave}>
            Cancelar
          </button>
          <label className="flex min-h-11 basis-full items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={saveAsReference} onChange={(e) => setSaveAsReference(e.target.checked)} className="h-4 w-4" />
            Es referencia (meta de renta, no un apartamento real)
          </label>
        </div>
      )}

      {undo && (
        <div
          role="status"
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-lg bg-fg py-1.5 pl-4 pr-1.5 text-sm text-white shadow-lg"
        >
          <span className="min-w-0 truncate">Cargado «{undo.name}»</span>
          <button
            type="button"
            className="min-h-11 shrink-0 rounded-md px-3 font-medium underline underline-offset-2 hover:bg-white/10"
            onClick={() => {
              onRestore(undo.state, undo.activeId);
              setUndo(null);
            }}
          >
            Deshacer
          </button>
        </div>
      )}
    </section>
  );
}
