"use client";

import { useMemo, type ReactNode } from "react";
import { formatMonth, formatSignedUsd, formatUsd } from "@/shared/format";
import type { PriceBaseline } from "@/features/settings/schema";
import { getWinnerState, MIN_LEAD_USD, rankScenarios, type RankedScenario } from "./ranking";
import type { Scenario } from "./schema";

interface WinnerStripProps {
  scenarios: Scenario[];
  baseline: PriceBaseline;
  activeId: string | null;
  /** Live monthly net of the scenario on screen, to show how much the winner improves on it. */
  activeNet: number;
  /** The active scenario has unsaved edits, so the figures here (saved values) differ from the screen. */
  dirty: boolean;
  onSelect: (scenario: Scenario) => void;
}

function StatusIcon({ ok }: { ok: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="8" />
      <path d={ok ? "m6.5 10.2 2.4 2.4 4.6-5" : "M7 10h6"} />
    </svg>
  );
}

function Stat({ label, children, tone }: { label: string; children: ReactNode; tone?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`mt-0.5 text-base font-semibold tabular-nums ${tone ?? "text-fg"}`}>{children}</dd>
    </div>
  );
}

/** Cross-scenario answer: which saved property wins. Secondary to VerdictHero, which judges the active one. */
export function WinnerStrip({ scenarios, baseline, activeId, activeNet, dirty, onSelect }: WinnerStripProps) {
  const { palmettoRenewalUsd, palmettoUtilitiesUsd, palmettoSqft, palmettoLeaseEndDate } = baseline;
  const state = useMemo(
    () => getWinnerState(rankScenarios(scenarios, { palmettoRenewalUsd, palmettoUtilitiesUsd, palmettoSqft, palmettoLeaseEndDate }), activeId),
    [scenarios, palmettoRenewalUsd, palmettoUtilitiesUsd, palmettoSqft, palmettoLeaseEndDate, activeId],
  );

  if (state.kind === "hidden") return null;

  const winner: RankedScenario | null = state.kind === "active" || state.kind === "other" ? state.winner : null;
  const lead = state.kind === "other" ? state.winner.net - activeNet : 0;

  const title =
    state.kind === "tie"
      ? `Empate técnico: ${state.leaders[0].scenario.name} y ${state.leaders[1].scenario.name}`
      : state.kind === "active"
        ? `${state.winner.scenario.name} es tu mejor opción`
        : `Mejor opción: ${state.winner.scenario.name}`;

  const note =
    state.kind === "tie"
      ? `Menos de ${formatUsd(MIN_LEAD_USD)}/mes los separa: ${formatSignedUsd(state.leaders[0].net)}/mes reales cada una.`
      : null;

  return (
    <section
      aria-label="Mejor escenario guardado"
      className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5"
    >
      <div className="min-w-0">
        <div className="flex items-start gap-2.5">
          <span className={`mt-0.5 ${state.kind === "tie" || (winner && !winner.compensates) ? "text-muted" : "text-yes"}`}>
            <StatusIcon ok={state.kind !== "tie" && (!winner || winner.compensates)} />
          </span>
          <p className="font-display text-base font-semibold leading-snug tracking-tight [overflow-wrap:anywhere] sm:text-lg">
            {title}
            {state.kind === "active" && dirty && (
              <span
                title="Las cifras son las del escenario guardado, no las de la pantalla."
                className="ml-2 inline-block rounded-full bg-marginal-wash px-2.5 py-1 align-middle text-xs font-medium tracking-normal text-marginal"
              >
                Modificado
              </span>
            )}
          </p>
        </div>
        {winner ? (
          <dl className={`mt-3 grid gap-x-5 gap-y-3 pl-[1.875rem] sm:flex sm:flex-wrap sm:gap-x-8 ${lead > 0 ? "grid-cols-2" : "grid-cols-3"}`}>
            <Stat label="Neto real">
              {formatSignedUsd(winner.net)}
              <span className="font-normal text-muted">/mes</span>
            </Stat>
            <Stat label="Equilibrio">{Number.isFinite(winner.beMonth) ? `Mes ${formatMonth(winner.beMonth)}` : "—"}</Stat>
            <Stat label="Plazo">{winner.scenario.leaseMonths} meses</Stat>
            {lead > 0 && (
              <Stat label="Vs. el actual" tone="text-yes">
                {formatSignedUsd(lead)}
                <span className="font-normal">/mes</span>
              </Stat>
            )}
          </dl>
        ) : (
          <p className="mt-1.5 pl-[1.875rem] text-sm tabular-nums text-muted [overflow-wrap:anywhere]">{note}</p>
        )}
        {winner && !winner.compensates && (
          <p className="mt-2 pl-[1.875rem] text-sm text-muted">
            Mayor neto, pero no compensa: el equilibrio supera la mitad del plazo.
          </p>
        )}
      </div>
      {state.kind === "other" && (
        <button
          type="button"
          onClick={() => onSelect(state.winner.scenario)}
          aria-label={`Cargar ${state.winner.scenario.name}`}
          className="btn min-h-11 shrink-0 px-5 text-sm font-medium"
        >
          Cargar
        </button>
      )}
    </section>
  );
}
