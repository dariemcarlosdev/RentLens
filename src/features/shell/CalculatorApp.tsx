"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { calculate, DEFAULT_PROPERTY_NAME } from "@/features/calculation/calculator";
import { deleteScenario, fetchScenarios, saveScenario } from "@/features/scenarios/api";
import { fetchState, saveState } from "@/features/state/api";
import { formatMonth, formatUsd } from "@/shared/format";
import { scenarioFieldsSchema, toCalculatorInput, type Scenario } from "@/features/scenarios/schema";
import type { Baseline } from "@/features/settings/schema";
import { DEFAULT_STATE, type CalculatorState } from "@/features/state/schema";
import { getVerdict } from "@/features/verdict/verdict";
import { ControlDeck } from "@/features/state/ControlDeck";
import { buildScenarioOverlays } from "@/features/comparison/overlays";
import { CostChart } from "@/features/comparison/CostChart";
import { AboutRentLens } from "@/features/shell/AboutRentLens";
import { PalmettoSettings } from "@/features/settings/PalmettoSettings";
import { ReceiptPanel } from "@/features/calculation/ReceiptPanel";
import { ScenarioManager, sameState } from "@/features/shell/ScenarioManager";
import { WinnerStrip } from "@/features/scenarios/WinnerStrip";
import { VerdictHero } from "@/features/verdict/VerdictHero";
import { DEFAULT_LOCALE, I18nProvider, messages, type Locale } from "@/shared/i18n";
import { LanguageToggle } from "@/shared/ui/LanguageToggle";
import { TourInvite } from "@/features/onboarding/TourInvite";
import { startTour } from "@/features/onboarding/tour";

const SAVE_DEBOUNCE_MS = 300;
/** Matches the fade-out duration in the content wrapper below. */
const LOCALE_FADE_MS = 140;

/** Keeps the current Palmetto baseline and language: both are global, so scenarios never overwrite them. */
function withBaseline(
  fields: Omit<CalculatorState, keyof Baseline | "locale" | "tourSeen">,
  current: CalculatorState,
): CalculatorState {
  return {
    ...fields,
    locale: current.locale,
    tourSeen: current.tourSeen,
    palmettoRenewalUsd: current.palmettoRenewalUsd,
    palmettoUtilitiesUsd: current.palmettoUtilitiesUsd,
    palmettoRefundUsd: current.palmettoRefundUsd,
    palmettoLeaseEndDate: current.palmettoLeaseEndDate,
    palmettoSqft: current.palmettoSqft,
    palmettoName: current.palmettoName,
  };
}

/** Intro content (e.g. the about section) is rendered between the header and the calculator. */
export function CalculatorApp() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [state, setState] = useState<CalculatorState | null>(null);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingLocale, setPendingLocale] = useState<Locale | null>(null);
  const hydrated = useRef(false);
  const localeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const locale = state?.locale ?? DEFAULT_LOCALE;
  const t = messages[locale];

  const load = useCallback(async () => {
    try {
      const [remoteState, remoteScenarios] = await Promise.all([
        fetchState(),
        fetchScenarios(),
      ]);
      setError(null);
      setScenarios(remoteScenarios);
      setState(remoteState ?? DEFAULT_STATE);
    } catch {
      setState((current) => current ?? DEFAULT_STATE);
      setError(messages[DEFAULT_LOCALE].app.dbConnect);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  // Debounced persistence; skip the first hydrated value so loading never overwrites Neon.
  useEffect(() => {
    if (!state) return;
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      saveState(state, controller.signal).catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(messages[state.locale].app.dbSave);
      });
    }, SAVE_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [state]);

  const input = useMemo(
    () => (state ? toCalculatorInput(state) : null),
    [state],
  );
  const result = useMemo(() => (input ? calculate(input) : null), [input]);
  const renewalUsd = state?.palmettoRenewalUsd;
  const utilitiesUsd = state?.palmettoUtilitiesUsd;
  const palmettoSqft = state?.palmettoSqft;
  const leaseEndDate = state?.palmettoLeaseEndDate;
  const overlays = useMemo(
    () =>
      renewalUsd === undefined || utilitiesUsd === undefined || palmettoSqft === undefined || leaseEndDate === undefined
        ? []
        : buildScenarioOverlays(
            scenarios,
            { palmettoRenewalUsd: renewalUsd, palmettoUtilitiesUsd: utilitiesUsd, palmettoSqft, palmettoLeaseEndDate: leaseEndDate },
            activeId,
          ),
    [scenarios, renewalUsd, utilitiesUsd, palmettoSqft, leaseEndDate, activeId],
  );

  const patch = useCallback((change: Partial<CalculatorState>) => {
    setState((current) => (current ? { ...current, ...change } : current));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.meta.title;
  }, [locale, t]);

  useEffect(
    () => () => {
      if (localeTimer.current) clearTimeout(localeTimer.current);
    },
    [],
  );

  // Fade out, swap the language, fade in; reduced motion swaps immediately.
  const changeLocale = useCallback(
    (next: Locale) => {
      if (localeTimer.current) clearTimeout(localeTimer.current);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        patch({ locale: next });
        return;
      }
      setPendingLocale(next);
      localeTimer.current = setTimeout(() => {
        patch({ locale: next });
        setPendingLocale(null);
      }, LOCALE_FADE_MS);
    },
    [patch],
  );

  // Accepting or dismissing both count as "seen": the invite never returns, the header link replays the tour.
  const markTourSeen = useCallback(() => {
    setState((current) => (current && !current.tourSeen ? { ...current, tourSeen: true } : current));
  }, []);

  const launchTour = useCallback(() => {
    markTourSeen();
    void startTour(t.tour);
  }, [markTourSeen, t]);

  const runBusy = useCallback(
    async (action: () => Promise<void>, failure: string) => {
      setBusy(true);
      setError(null);
      try {
        await action();
      } catch {
        setError(failure);
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const header = (
    <header className="mb-8 flex items-center justify-between gap-4 border-b border-line pb-4">
      <div className="flex min-w-0 items-center gap-3">
        <Image src="/icon.svg" alt="" width={40} height={40} unoptimized priority className="size-10 shrink-0" />
        <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
        <h1 className="font-brand text-2xl font-bold tracking-tighter">
          Rent
          <span className="text-focus">
            Lens
          </span>
        </h1>
        <p className="text-sm text-muted">{t.app.tagline}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
      <LanguageToggle value={pendingLocale ?? locale} onChange={changeLocale} disabled={!state} />
      <button
        type="button"
        onClick={() => setSettingsOpen(true)}
        data-tour="settings"
        disabled={!state}
        aria-label={t.app.settingsLabel(state?.palmettoName ?? DEFAULT_PROPERTY_NAME)}
        aria-haspopup="dialog"
        className="btn inline-flex size-11 shrink-0 items-center justify-center disabled:opacity-50"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>
      </div>
    </header>
  );

  if (!state || !input || !result) {
    return (
      <I18nProvider locale={locale}>
        {header}
        <AboutRentLens baselineName={null} />
        <p role="status" className="py-24 text-center text-sm text-muted">
          {t.app.loading}
        </p>
      </I18nProvider>
    );
  }

  const verdict = getVerdict(result, input, state.palmettoName, t.verdict);

  const activeScenario = scenarios.find((s) => s.id === activeId) ?? null;

  const handleSelect = (scenario: Scenario) => {
    setActiveId(scenario.id);
    setState((current) =>
      current
        ? withBaseline(scenarioFieldsSchema.parse(scenario), current)
        : current,
    );
  };

  const handleSaveNew = (name: string, isReference: boolean) =>
    runBusy(async () => {
      const scenario: Scenario = {
        ...scenarioFieldsSchema.parse(state),
        id: crypto.randomUUID(),
        name,
        isReference,
      };
      await saveScenario(scenario);
      setScenarios((list) => [...list, scenario]);
      setActiveId(scenario.id);
    }, t.app.errSave);

  const handleUpdate = () => {
    const current = scenarios.find((s) => s.id === activeId);
    if (!current) return;
    void runBusy(async () => {
      const updated: Scenario = {
        ...scenarioFieldsSchema.parse(state),
        id: current.id,
        name: current.name,
        isReference: current.isReference,
      };
      await saveScenario(updated);
      setScenarios((list) =>
        list.map((s) => (s.id === updated.id ? updated : s)),
      );
    }, t.app.errUpdate);
  };

  // Name/flag edits keep the stored values: they must not overwrite them with unsaved edits on screen.
  const handleEdit = (id: string, patch: { name?: string; isReference?: boolean }) => {
    const current = scenarios.find((s) => s.id === id);
    if (!current) return;
    void runBusy(async () => {
      const edited: Scenario = { ...current, ...patch };
      await saveScenario(edited);
      setScenarios((list) => list.map((s) => (s.id === id ? edited : s)));
    }, t.app.errEdit);
  };

  const handleDelete = (id: string) =>
    runBusy(async () => {
      await deleteScenario(id);
      setScenarios((list) => list.filter((s) => s.id !== id));
      setActiveId((current) => (current === id ? null : current));
    }, t.app.errDelete);

  const kpis = [
    { label: t.app.kpiCashIn, value: formatUsd(result.totalCashNeeded) },
    {
      label: t.app.kpiNetAfterRefund,
      value: formatUsd(result.netCashAfterRefund),
    },
    { label: t.app.kpiNonRefundable, value: formatUsd(result.sunkCost) },
    {
      label: t.app.kpiBreakEven,
      value: Number.isFinite(result.beMonth)
        ? t.app.kpiMonth(formatMonth(result.beMonth))
        : t.app.kpiNever,
    },
  ];

  return (
    <I18nProvider locale={locale}>
      {header}
      <div className={`transition-opacity duration-150 ease-out motion-reduce:transition-none ${pendingLocale ? "opacity-0" : "opacity-100"}`}>
      {!state.tourSeen && <TourInvite onStart={launchTour} onDismiss={markTourSeen} />}
      <AboutRentLens baselineName={state.palmettoName} onStartTour={launchTour} />
      <PalmettoSettings
        open={settingsOpen}
        baseline={{
          palmettoRenewalUsd: state.palmettoRenewalUsd,
          palmettoUtilitiesUsd: state.palmettoUtilitiesUsd,
          palmettoRefundUsd: state.palmettoRefundUsd,
          palmettoLeaseEndDate: state.palmettoLeaseEndDate,
          palmettoSqft: state.palmettoSqft,
          palmettoName: state.palmettoName,
        }}
        onChange={patch}
        onClose={() => setSettingsOpen(false)}
      />
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-10">
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 rounded-lg bg-no-wash px-4 py-3 text-sm text-no lg:col-span-2"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void load()}
              className="btn min-h-11 shrink-0 px-4 font-medium text-fg"
            >
              {t.app.retry}
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 lg:col-span-2">
          <ScenarioManager
            scenarios={scenarios}
            activeId={activeId}
            state={state}
            busy={busy}
            onSelect={handleSelect}
            onRestore={(previous, previousId) => {
              setActiveId(previousId);
              setState((current) =>
                current ? withBaseline(previous, current) : current,
              );
            }}
            onSaveNew={(name, isReference) => void handleSaveNew(name, isReference)}
            onUpdate={handleUpdate}
            onNewDraft={() => {
              setActiveId(null);
              setState((current) => (current ? withBaseline(DEFAULT_STATE, current) : current));
            }}
            onEdit={handleEdit}
            onDelete={(id) => void handleDelete(id)}
          />
          <WinnerStrip
            scenarios={scenarios}
            baseline={state}
            activeId={activeId}
            activeNet={result.netMonthlyReal}
            dirty={activeScenario !== null && !sameState(state, activeScenario)}
            onSelect={handleSelect}
          />
        </div>

        <div className="flex flex-col gap-8 lg:col-start-2 lg:row-start-3 [&>section+section]:rule [&>section+section]:pt-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">{t.app.activeScenario}</p>
              <h2
                className={`mt-1 font-display text-xl font-semibold leading-snug tracking-tight [overflow-wrap:anywhere] sm:text-2xl ${activeScenario ? "text-fg" : "text-muted"}`}
              >
                {activeScenario ? activeScenario.name : t.app.draft}
              </h2>
              <p className="mt-1 text-sm tabular-nums text-muted">
                {t.app.beds(state.beds)} · {t.app.baths(state.baths)}
                {state.sqft ? ` · ${state.sqft} sqft` : ""}
              </p>
            </div>
            {activeScenario && !sameState(state, activeScenario) && (
              <span className="mt-0.5 shrink-0 rounded-full bg-marginal-wash px-2.5 py-1 text-xs font-medium text-marginal">{t.app.modified}</span>
            )}
          </div>
          <VerdictHero result={result} input={input} baselineName={state.palmettoName} />
          <CostChart
            result={result}
            leaseMonths={input.leaseMonths}
            palmettoTotalUsd={input.palmettoTotalUsd}
            baselineName={state.palmettoName}
            tier={verdict.tier}
            overlays={overlays}
          />
          <dl className="rounded-lg border border-line bg-surface text-sm">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="flex items-baseline justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0"
              >
                <dt className="text-muted">{kpi.label}</dt>
                <dd className="font-semibold">{kpi.value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex gap-2">
            {[1715, 1650].map((rent) => (
              <button
                key={rent}
                type="button"
                onClick={() => patch({ baseRentUsd: rent })}
                className="btn min-h-11 flex-1 px-3 text-sm font-medium"
              >
                {rent === 1715 ? t.app.presetLimit : t.app.presetIdeal} {formatUsd(rent)}
              </button>
            ))}
          </div>
          <ReceiptPanel result={result} input={input} baselineName={state.palmettoName} />
        </div>

        <div className="lg:sticky lg:top-6 lg:col-start-1 lg:row-start-3">
          <ControlDeck state={state} onChange={patch} />
        </div>
      </div>
      </div>
    </I18nProvider>
  );
}
