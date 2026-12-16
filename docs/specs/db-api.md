# Spec — DB schema & API routes
## Problem
Scenarios and calculator state must persist in Neon (not localStorage) so phone and desktop share one source of truth.
## Goals
- [ ] `src/lib/schemas.ts`: zod schemas for scenario + state payloads, `toCalculatorInput`, `DEFAULT_SCENARIOS` (unit tested)
- [ ] `src/db/schema.ts`: `scenarios` + `calculator_state` tables; `src/db/index.ts` Neon client
- [ ] `GET/POST/DELETE /api/scenarios` (DELETE by `?id=`), seeds defaults when table empty
- [ ] `GET/PUT /api/state` (single row)
- [ ] Every payload zod-validated; bad payload gives 400 + issue list
## Non-goals
Auth, multi-user, UI, optimistic sync logic (client work).
## User stories
As the renter, I want my scenarios and last inputs saved server-side, so that any device shows the same numbers.
## Acceptance criteria
- Valid scenario round-trips POST then GET; POST with existing id updates (upsert)
- Empty table then GET returns the 3 legacy defaults
- `leaseMonths` outside ALLOWED_TERMS, `moveInDate` outside 2027-02-01..03-01 or impossible date, negative money: 400
- DB failure: 500 with generic JSON error, no stack/secret leak
- `npm run typecheck && npm run test && npm run build` green
## Mock data shape
```ts
{ id, name, propType, leaseMonths, moveInDate, baseRentUsd, freeMonths,
  addMonthlyFeesUsd, appFeeUsd, adminFeeUsd, moveInFeesUsd, physicalMoveUsd,
  sqft /* int|null */, beds /* int, default 1 */, baths /* 0.5 steps, default 1 */ }
```
State = same shape minus `id`/`name`, plus baseline `palmettoRenewalUsd`, `palmettoUtilitiesUsd`, `palmettoSqft` (default 700). `sqft`/`beds`/`baths`/`palmettoSqft` are informational: stripped by `toCalculatorInput`; payloads without them still parse (defaults). API/DB field is `freeMonths` (legacy backup compat); mapped to engine `rawFreeMonths`.
## UI surfaces
None (routes only). Consumers later: ControlDeck, ScenarioManager.
## Open questions
- No auth: anyone with the URL can write. Acceptable for personal tool? (assumed yes)
- State is one global row (`id = 'default'`).
## Out of scope
Rate limiting, migrations beyond `drizzle-kit push`, import/export UI.

## Access control (shared secret)
- `src/proxy.ts` guards every page and `/api/*` with HTTP Basic auth; the password must equal `APP_PASSWORD`; the username must equal `APP_USERNAME` when that is set, otherwise it is ignored.
- `APP_PASSWORD` unset: open in development, `503` in production (fails closed).
- State-changing requests whose `Origin` differs from `Host` get `403` (Basic credentials are sent cross-site by browsers).
- Single-user model: no per-user ownership of scenarios or state.
