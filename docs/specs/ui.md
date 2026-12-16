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
Verdict = headline sentence + flat tone chip + inline metrics. KPIs = one hairline table. Receipt = plain ledger. Chart = dashed muted baseline vs. tone line, light tooltip.
Tokens: bg #07080c, surface #0e1016, surface-2 #151823, line #232838, line-strong #343b52, fg #eceef5, muted #8a92a8.

## Acceptance criteria
- 16px inputs at <=600px; touch targets >=44px; visible focus ring; `prefers-reduced-motion` honored
- Chart container 235px desktop / 205px mobile, renders for 12 months
- Verdict logic is `compensates` from engine; tier copy matches legacy
- Network failure shows visible Spanish error + retry; UI still usable with local values
- `npm run typecheck && npm run test && npm run build` green
## Open questions
- Light theme only for v1 (dark removed by request).
## Out of scope
Multi-property compare, sharing links.
