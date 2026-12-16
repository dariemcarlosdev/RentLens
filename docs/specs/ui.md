# Spec — UI components
## Problem
Engine + API exist but nothing the renter can touch. Need a mobile-first Spanish UI with a distinctive (non-template) look.
## Goals
- [ ] `ControlDeck`, `VerdictHero`, `ReceiptPanel`, `CostChart`, `ScenarioManager`, `page.tsx` shell per CLAUDE.md
- [ ] Pure helpers tested first: `format.ts`, `series.ts` (cumulative cost), `verdict.ts` (3-tier Spanish copy)
- [ ] State loads from `/api/state`, writes debounced 300ms; scenarios CRUD via `/api/scenarios`; JSON export/import removed (data persists in Neon)
- [ ] PWA manifest + iOS meta tags
## Non-goals
Dark theme, auth, offline cache, animations beyond state transitions.
## Design direction (v3, "light paper-tech")
Light, minimal startup look: cool-gray canvas #f6f7f9, white surfaces, near-black ink #0e1217 as the only accent (primary buttons, active segments), blue #2457ff reserved for focus/caret. Hairline rules instead of card boxes; no glow, gradients, glass, kicker labels or logo tile.
Host Grotesk for UI and tabular numerals, Funnel Display for wordmark and headings. Flat semantic tones: yes #0b7a4b / marginal #96590a / no #bd2b2b on soft washes.
Verdict = headline sentence + flat tone chip + inline metrics. KPIs = one hairline table. Receipt = plain ledger. Chart = cumulative savings (`stay − move`) as a bold ink line over a thin zero line labelled "Renovar = $0"; a Ahorro/Costo toggle switches to the cumulative-cost view (dashed muted Renovar vs. tone Mudarse). Direct end labels, readout above the chart, no tooltip.
Tokens: bg #07080c, surface #0e1016, surface-2 #151823, line #232838, line-strong #343b52, fg #eceef5, muted #8a92a8.

## Scenario comparison (savings chart)
Compare other saved scenarios against the current one. Code: `ScenarioPicker.tsx`, `CostChart.tsx`, `lib/overlays.ts`, `lib/theme.ts` (`OVERLAY_STYLES`).
- Opt-in: every load starts with nothing selected; no persistence (not even sessionStorage). Selection survives the Ahorro/Costo toggle only.
- Only in Ahorro view; the active scenario is excluded; built with the current global Palmetto baseline.
- Max 3 lines at once (more is unreadable). Each gets a fixed color slot (blue, violet, teal) plus a dash pattern, so color is never the only cue. Verdict green/amber/red and brass are never used for comparisons.
- Current scenario = bold solid ink line, named "Actual" in a chip next to the comparison chips. With any comparison selected the tone fill is dropped.
- Picker adapts to count: 0 others = hidden; 1 = single toggle "Comparar con {nombre}"; 2+ = disclosure "Comparar con tus otros escenarios · N guardados", checkbox rows >=44px, list ranked by net savings at end of term, search when >6, "Quitar todos", disabled rows + notice at the max.
- Selected scenarios show as chips (swatch, name, savings at the hovered month; "—" past their own term).
- Chart `<Line>` is remounted via `key` (mode + shown ids): react-chartjs-2 ignores a changed `plugins` prop.

## Unit details (sqft, beds, baths)
Informational only: never enters the engine, verdict or chart. Saved per scenario in Neon.
- `ControlDeck` "Unidad" block: `sqft` (optional integer input, empty = unknown), `beds` and `baths` steppers (defaults 1 / 1, baths step 0.5).
- With sqft set, show rent per sqft (`baseRentUsd / sqft`) next to Palmetto's (`palmettoRenewalUsd / palmettoSqft`).
- Palmetto size (`palmettoSqft`, default 700) is global baseline, edited in the Palmetto settings dialog.
- `ScenarioManager` rows show `beds/baths · N sqft` (sqft omitted when unknown).
- Existing scenarios load with sqft empty, beds 1, baths 1.

## Acceptance criteria
- 16px inputs at <=600px; touch targets >=44px; visible focus ring; `prefers-reduced-motion` honored
- Chart container 235px desktop / 205px mobile, renders for 12 months (current: 280px / 220px)
- Comparison: nothing preselected on load; 4th selection blocked at 3; no horizontal scroll at 390px; end labels never overlap
- Verdict logic is `compensates` from engine; tier copy matches legacy
- Network failure shows visible Spanish error + retry; UI still usable with local values
- `npm run typecheck && npm run test && npm run build` green
## Scenario selection & rename
- Results column shows "Escenario **{nombre}**" above the verdict; no active scenario = "Borrador sin guardar"; unsaved edits add a "Modificado" chip.
- Each saved row has a rename (pencil) action: inline input, Enter/Guardar commits, Esc/Cancelar aborts, empty or unchanged name is a no-op.
- Rename persists only the name (stored values untouched, never the on-screen edits) via the existing upsert `POST /api/scenarios`.
## Open questions
- Light theme only for v1 (dark removed by request).
## Out of scope
Sharing links, remembering comparison picks across visits, a "compare with the best" shortcut, comparing in Costo view.
