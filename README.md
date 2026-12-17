<div align="center">

<img src="public/logo/rentlens-wordmark.svg" alt="RentLens" height="56" />

### Should you renew your lease, or move? Get the honest number.

A mobile-first financial decision calculator that prices a rental move **the way it really costs**: double rent overlap, deposits, fees, free months, moving costs, break-even, and a clear verdict. Spanish UI, built for the South Florida market.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-Serverless_Postgres-00E599?logo=postgresql&logoColor=white)
![Drizzle](https://img.shields.io/badge/Drizzle-ORM-C5F74F?logo=drizzle&logoColor=black)
![Tests](https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white)
![Deploy](https://img.shields.io/badge/deploy-Vercel-000000?logo=vercel&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa&logoColor=white)

</div>

---

## Table of contents

1. [The problem](#the-problem)
2. [What RentLens does](#what-rentlens-does)
3. [Feature tour](#feature-tour)
4. [The financial model](#the-financial-model)
5. [Architecture](#architecture)
6. [Vertical-slice modules](#vertical-slice-modules)
7. [Data model](#data-model)
8. [API reference](#api-reference)
9. [Authentication and security](#authentication-and-security)
10. [Tech stack](#tech-stack)
11. [Quality: testing and engineering gates](#quality-testing-and-engineering-gates)
12. [Getting started](#getting-started)
13. [Project structure](#project-structure)
14. [Deployment](#deployment)
15. [Design principles](#design-principles)
16. [Roadmap](#roadmap)

---

## The problem

Choosing between **renewing a lease** and **moving to a cheaper unit** looks like a one-line comparison: *"new rent is $200 lower, so I save $200."* It is almost never true.

| What renters actually overlook | Why it breaks the math |
|---|---|
| **Double-rent overlap** | The old lease is paid through its end date while the new one may already have started; those days are pure sunk cost. |
| **Entry fees** | Application and admin fees are non-refundable and paid up front. |
| **Deposits vs. fees** | A "move-in fee" is refundable at a complex but not at a condo; one product, two completely different cash flows. |
| **Last month up front** | Condos often require it, which inflates day-one cash. |
| **Free months** | "2 months free" on a 12-month lease is a discount spread over the term, not a monthly rent cut. |
| **Different lease lengths** | A 16-month offer cannot be compared to a 12-month offer by total cost alone. |
| **Moving cost** | Movers, truck, and utilities transfer are real money. |
| **Refund timing** | The old deposit comes back only after vacating, so cash needed on day one is higher than the net cost. |

Generic rent calculators treat "monthly rent" as the only variable. Spreadsheets get it right once and then rot. **RentLens encodes the full cost model once, tests it, and answers three questions instantly:**

1. Does moving **pay off**?
2. How much do I **really** gain per month, net of everything?
3. In **which month** do I recover the cost of moving?

## What RentLens does

- Models a **current lease (baseline)** and any number of **candidate apartments** (complex or condo) side by side.
- Computes **cash needed on move-in day**, **sunk cost**, **real net monthly gain**, and **break-even month**.
- Renders a **verdict** (Yes / Marginal / No) that does not rely on color alone.
- Plots **cumulative cost over the lease term** for staying vs. moving, with up to three saved properties overlaid for comparison.
- **Ranks** saved properties by comparable net monthly gain, ignoring noise-level leads.
- **Persists everything in a serverless Postgres database**, so the state survives devices, tabs, and refreshes.

## Feature tour

| Surface | What it gives you |
|---|---|
| **Verdict hero** | One decision banner plus the real net monthly gain; the number that matters leads, everything else explains it. |
| **Control deck** | One-handed steppers, lease-term listbox (12/13/14/16 months), native date picker with a live overlap badge (`0d` / `Nd doble`), complex/condo toggle. |
| **Receipt panel** | Move-in cash breakdown: upfront, deposit, last month, entry fees, move cost, overlap, refund, net. |
| **Cost chart** | Cumulative cost lines (stay vs. move), break-even crossing, end-values labeled above the lines; scenario overlays (max 3, searchable). |
| **Scenario manager** | Save, update, delete, "save as new", "new draft", with a **5-second undo**. |
| **Property totals** | Total cost per saved property for the selected term, with "Best" ranking and Ideal / Limit reference targets. |
| **Baseline settings** | Editable current-lease name, renewal rent, utilities, and square footage. |
| **PWA shell** | Web manifest, iOS home-screen meta tags, safe-area handling, no iOS input zoom. |

> All user-facing copy, labels, and verdicts are in **Spanish** by product decision.

## The financial model

The engine lives in a single **pure TypeScript module** with zero React, DOM, or database imports (`src/features/calculation/calculator.ts`). Constants and formulas are fixed by spec and covered by tests.

```text
freeMonths     = min(leaseMonths, max(0, rawFreeMonths))
effectiveBase  = baseRentUsd * (leaseMonths - freeMonths) / leaseMonths
newAllIn       = effectiveBase + addMonthlyFeesUsd

complex  -> entryFees = app + admin          | deposit = moveInFees (refundable) | lastMonth = 0
condo    -> entryFees = app + admin + moveIn | deposit = baseRent                | lastMonth = baseRent

overlapDays    = days between moveInDate and lease end of current unit (0..28)
overlapCost    = round(newAllIn / 28 * overlapDays)
sunkCost       = entryFees + physicalMoveUsd + overlapCost
moveInUpfront  = baseRent + lastMonth + deposit
totalCash      = moveInUpfront + sunkCost
netCash        = totalCash - currentDepositRefund

monthlyDiff    = currentAllIn - newAllIn
netTerm        = monthlyDiff * leaseMonths - sunkCost
netMonthlyReal = netTerm / leaseMonths
breakEvenMonth = monthlyDiff > 0 ? sunkCost / monthlyDiff : Infinity
compensates    = netMonthlyReal >= $100  AND  breakEvenMonth <= leaseMonths / 2
```

**Why the verdict threshold is proportional:** break-even must land in the first half of *whatever* term you pick, so a 16-month lease is judged fairly against a 12-month one.

## Architecture

### System context

```mermaid
flowchart LR
    U[Renter<br/>mobile or desktop] -->|HTTPS + Basic auth| V[Vercel Edge/Node<br/>Next.js 16 App Router]
    V -->|serverless HTTP driver| N[(Neon<br/>PostgreSQL)]
    subgraph Next.js app
      P[proxy.ts<br/>access gate] --> UI[React 19 UI<br/>client components]
      P --> API[Route Handlers<br/>/api/state, /api/scenarios]
    end
    UI -->|debounced 300 ms| API
    API -->|Drizzle ORM| N
```

### Request flow: tapping a stepper

```mermaid
sequenceDiagram
    participant User
    participant UI as CalculatorApp (client)
    participant Engine as features/calculation (pure)
    participant API as /api/state
    participant DB as Neon Postgres
    User->>UI: taps +/- on rent
    UI->>Engine: calculate(input)
    Engine-->>UI: result (instant, no network)
    UI-->>User: verdict, receipt, chart re-render
    UI->>UI: debounce 300 ms
    UI->>API: PUT state (zod-validated)
    API->>DB: upsert single state row
    DB-->>API: ok
```

The UI never waits on the network to show a number: the engine runs locally and **persistence is a debounced side effect**. The database is the source of truth on load, not a cache of local storage.

### Layering

```text
┌──────────────────────────────────────────────────────────────┐
│ proxy.ts            access gate (Basic auth + same-origin)   │
├──────────────────────────────────────────────────────────────┤
│ app/   routing only: page.tsx, layout, api/*/route.ts        │
│        (one-line re-exports of feature route handlers)       │
├──────────────────────────────────────────────────────────────┤
│ features/<slice>/  logic + zod schema + API + UI per slice   │
│   calculation, verdict, comparison, scenarios, settings,     │
│   state, access, shell                                       │
├──────────────────────────────────────────────────────────────┤
│ shared/  format, validation, http, ui/Stepper (no features)  │
├──────────────────────────────────────────────────────────────┤
│ db/  Drizzle schema + lazy Neon client (central: drizzle-kit)│
└──────────────────────────────────────────────────────────────┘
```

Key design decisions:

| Decision | Reason |
|---|---|
| **Pure engine, no I/O** | Deterministic, trivially unit-tested, reusable server or client. |
| **One zod schema, three consumers** | each slice's `schema.ts` validates API payloads, derives TypeScript types, and mirrors the DB columns, so drift is a compile/test failure. |
| **Lazy DB client** | `next build` never requires `DATABASE_URL`; only requests that touch the DB do. |
| **Idempotent writes** | Upserts (`onConflictDoUpdate`) and `onConflictDoNothing` seeding survive retries and concurrent first loads. |
| **Single state row** | One-user product: `calculator_state` holds one row keyed `default`; no accounts needed to be correct. |
| **Canvas theme constants** | Chart.js cannot read CSS variables, so `features/comparison/theme.ts` is the one documented mirror of the design tokens. |

## Vertical-slice modules

Features are organized by **business capability**, each owning its logic, validation, persistence, and UI. Slices depend only on `calculation` and `shared/`, plus a strictly one-way chain (no cycles): `calculation` <- `settings`, `verdict` <- `scenarios` <- `comparison`, `state` <- `shell`. `shell` composes everything. `db/` stays central because drizzle-kit needs one schema entry point.

| Slice | Responsibility | Folder | API / DB | UI |
|---|---|---|---|---|
| **Cost calculation** | Full cost model, overlap, break-even | `features/calculation/` | (pure) | `ReceiptPanel` |
| **Verdict** | Yes / Marginal / No decision and copy | `features/verdict/` | (pure) | `VerdictHero` |
| **Comparison** | Cumulative series, overlays, chart, per-property totals | `features/comparison/` | (derived) | `CostChart`, `ScenarioPicker`, `PropertyTotals` |
| **Scenarios** | Schema, ranking, client API, save / delete / seed | `features/scenarios/` | `api/scenarios` -> `scenarios` | (consumed by shell) |
| **Baseline settings** | Current-lease name, rent, utilities, sqft | `features/settings/` | `calculator_state` columns | `PalmettoSettings` |
| **Live state** | Current calculator state, controls, debounced sync | `features/state/` | `api/state` -> `calculator_state` | `ControlDeck` |
| **Access control** | Shared-secret gate for pages and API | `features/access/` | `proxy.ts` | browser Basic prompt |
| **Shell** | Composition and onboarding | `features/shell/` | (none) | `CalculatorApp`, `ScenarioManager`, `AboutRentLens` |

Each slice keeps its own tests next to the code. `app/api/*/route.ts` files are one-line re-exports (`export { GET, POST, DELETE } from '@/features/scenarios/route'`) so Next.js routing stays intact while the logic lives in the slice.

## Data model

Two tables share one column set (`calculatorColumns`), so a saved scenario and the live state are structurally identical, and loading a scenario is a plain copy.

```mermaid
erDiagram
    scenarios {
        text id PK
        text name
        boolean is_reference
        text prop_type "complex | condo"
        int lease_months "12,13,14,16"
        text move_in_date "YYYY-MM-DD"
        float base_rent_usd
        float free_months
        float add_monthly_fees_usd
        float app_fee_usd
        float admin_fee_usd
        float move_in_fees_usd
        float physical_move_usd
        int sqft "nullable"
        int beds
        float baths
        timestamptz created_at
        timestamptz updated_at
    }
    calculator_state {
        text id PK "always 'default'"
        float palmetto_renewal_usd
        float palmetto_utilities_usd
        int palmetto_sqft
        text palmetto_name
        timestamptz updated_at
    }
```

- **Schema as code:** `src/db/schema.ts` (Drizzle), pushed with `npx drizzle-kit push`.
- **Seeding:** the first `GET /api/scenarios` on an empty table inserts default scenarios, safely under concurrent first requests.
- **Migrations policy:** additive columns carry defaults (`beds`, `baths`, `palmetto_*`) so existing rows stay valid.

## API reference

All routes are Next.js Route Handlers, validated with **zod**, and return Spanish error messages.

| Method | Route | Purpose | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/state` | Load current calculator state | `200` state or `null` (client uses defaults) | `500` |
| `PUT` | `/api/state` | Upsert the single state row | `200` saved state | `400` invalid, `500` |
| `GET` | `/api/scenarios` | List scenarios (seeds defaults if empty) | `200` array | `500` |
| `POST` | `/api/scenarios` | Create or update a scenario (upsert by `id`) | `200` scenario | `400` invalid, `500` |
| `DELETE` | `/api/scenarios?id=<id>` | Delete a scenario | `200` | `400` missing id, `500` |

Invalid payloads return `400` with the zod `issues` array so the client can pinpoint the field.

## Authentication and security

**Current model: single-user shared secret.** RentLens is a personal decision tool, not a multi-tenant SaaS, so it uses an HTTP Basic gate enforced in `src/proxy.ts` over **both pages and `/api/*`**.

| Concern | Implementation |
|---|---|
| **Gate** | `proxy.ts` runs on every request except public PWA assets (`_next/static`, icons, `manifest.json`). |
| **Credential check** | `Authorization: Basic` parsed in `features/access/auth.ts`; password required, username optional via `APP_USERNAME`. |
| **Timing attacks** | Constant-time comparison (`safeEqual`); both password and username are always evaluated. |
| **Fail closed** | `APP_PASSWORD` unset -> **503 in production**, open only in development. |
| **CSRF** | Browsers auto-attach cached Basic credentials cross-site, so non-safe methods require `Origin` host to match `Host` (`403` otherwise). Requests with no `Origin` (curl, server-side) still need valid credentials. |
| **Secret handling** | Password lives in server env only; never shipped in client JS. `.env*` is git-ignored. |
| **Input validation** | Every write is zod-parsed at the boundary; Drizzle parameterizes all queries (no string-built SQL). |
| **Errors** | Server errors are logged server-side and returned as a generic message, with no stack or DB detail leaked. |

Covered by `features/access/auth.test.ts` (Basic parsing, bad base64, missing separator, username toggle, same-origin rules).

**Not implemented (by design, today):** user accounts, per-user data isolation, rate limiting. Single global state row means this is intentionally one household's tool. See [Roadmap](#roadmap) for the multi-user path.

## Tech stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | **Next.js 16** (App Router, Turbopack) | `cacheComponents` and `partialPrefetching` enabled |
| UI | **React 19** | Client components for the interactive calculator |
| Language | **TypeScript** (strict) | Types derived from zod schemas |
| Styling | **Tailwind CSS 4** | Design tokens in `globals.css` `@theme` |
| Charts | **Chart.js 4** + `react-chartjs-2` | Explicit element registration, `maintainAspectRatio: false` |
| Validation | **zod 4** | Single source of truth for payloads and types |
| Database | **Neon** serverless PostgreSQL | HTTP driver `@neondatabase/serverless`, ideal for serverless |
| ORM | **Drizzle ORM** + `drizzle-kit` | Schema-as-code, `push` workflow |
| Testing | **Vitest 5** | Engine, schemas, ranking, overlays, series, verdict, format, auth, API routes |
| Lint | **ESLint 10** + `eslint-config-next` | |
| Hosting | **Vercel** | Auto-deploy on push to `main` |
| PWA | Web manifest + iOS meta tags | Installable, safe-area aware |

## Quality: testing and engineering gates

- **Engine-first TDD:** `calculator.ts` and its test suite are written before UI.
- **150+ unit tests** across 9 suites: all four lease terms, complex vs. condo fee split, overlap (`0d`, `7d`, `14d`), zero/negative savings (`breakEven === Infinity`), schema bounds, ranking noise floor, auth edge cases, and API route behavior.
- **Verification gate before any change is considered done:**

```bash
npm run typecheck && npm run test && npm run build
```

- **Frontend constraints enforced by convention:** 16px inputs on mobile (prevents iOS zoom), `100dvh` + `env(safe-area-inset-bottom)`, explicit chart container heights, AA contrast, visible focus, `prefers-reduced-motion` respected, verdict never color-only.
- **Conventional Commits** history (`feat(chart): ...`, `fix(stepper): ...`).

## Getting started

### Prerequisites

- Node.js 20+ and npm
- A [Neon](https://neon.tech) project (free tier works) with a pooled connection string

### 1. Install

```bash
git clone https://github.com/dariemcarlosdev/RentLens.git
cd RentLens
npm install
```

### 2. Configure environment

Create `.env.local` (git-ignored):

```bash
DATABASE_URL="postgresql://<user>:<password>@<host>/<db>?sslmode=require"
APP_PASSWORD="choose-a-strong-password"   # optional in dev, required in production
APP_USERNAME="optional-username"          # optional: if set, Basic username must match
```

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Neon pooled Postgres connection string |
| `APP_PASSWORD` | Production | Shared secret for the access gate (503 if unset in prod) |
| `APP_USERNAME` | No | When set, the Basic-auth username must match |

### 3. Create the schema

```bash
npx drizzle-kit push
```

### 4. Run

```bash
npm run dev        # http://localhost:3000
```

### Scripts

| Command | Action |
|---|---|
| `npm run dev` | Dev server |
| `npm run test` | Vitest unit tests |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run build` | Production build |
| `npx drizzle-kit push` | Sync schema to Neon |

## Project structure

```text
src/
├─ proxy.ts                  # access gate (Basic auth + same-origin check)
├─ app/                      # routing only
│  ├─ layout.tsx · page.tsx · globals.css (Tailwind 4 @theme tokens)
│  └─ api/{state,scenarios}/route.ts   # re-export feature handlers
├─ features/
│  ├─ calculation/  calculator · ReceiptPanel          (pure engine)
│  ├─ verdict/      verdict · VerdictHero
│  ├─ comparison/   series · overlays · theme · CostChart · ScenarioPicker · PropertyTotals
│  ├─ scenarios/    schema · api · ranking · route
│  ├─ settings/     schema · PalmettoSettings
│  ├─ state/        schema · api · route · ControlDeck
│  ├─ access/       auth
│  └─ shell/        CalculatorApp · ScenarioManager · AboutRentLens
├─ shared/           format · validation · http · ui/Stepper
└─ db/
   ├─ schema.ts              # Drizzle tables
   └─ index.ts               # lazy Neon client
public/                      # manifest.json, icons, wordmark SVGs
```

## Deployment

- **Vercel**, auto-deploys on every push to `main`.
- Set `DATABASE_URL` and `APP_PASSWORD` (and optionally `APP_USERNAME`) in the Vercel project environment.
- `next build` does not need a database; the Neon client is created lazily on first DB request.
- Apply schema changes with `npx drizzle-kit push` before deploying code that depends on them.

## Design principles

1. **The verdict and the net monthly number lead;** everything else explains them.
2. **Financial honesty:** show sunk costs and break-even, not just the saving.
3. **One hand, one phone:** few taps, large controls.
4. **Calm over spectacle:** it is a personal money decision, so no gamification.

## Roadmap

- [ ] Multi-user accounts (OAuth/OIDC) with per-user scenarios and row-level ownership
- [ ] Rate limiting on the API
- [ ] Configurable move-in window and lease terms (currently fixed by spec)
- [ ] Shareable read-only comparison links
- [ ] E2E tests (Playwright) for the mobile happy path

---

<div align="center">

Built by **[@dariemcarlosdev](https://github.com/dariemcarlosdev)** · Next.js · TypeScript · Neon

</div>
