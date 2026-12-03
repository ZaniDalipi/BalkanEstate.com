# Migration Progress — BalkanEstateAI

> Update this file in every migration PR: the phase status, the batch row, shims, and baseline numbers.

## Phases

| Phase | Name | Status | Started | Completed | Notes |
|---|---|---|---|---|---|---|
| 1 | Repository audit & architecture plan | Done | 2026-12-01 | 2026-12-01 | Docs commit `1aac624` (pushed to `refactor/modular-architecture`) |
| 1.5 | Security hotfix batch *(proposed, outside the six phases)* | Proposed | — | — | Needs separate approval ([plan](MIGRATION_PLAN.md#phase-15--security-hotfix-batch-proposed)) |
| 2 | Pilot feature implementation (Blog & News) | **Done: in review** | 2026-12-02 | 2026-12-02 | [PILOT_IMPLEMENTATION.md](PILOT_IMPLEMENTATION.md). Local commits only. The planned CI and test-harness gates are not done (out of the authorised pilot scope): see D7, D9 |
| 3 | Frontend modularization | **In progress** (B1 done) | 2026-12-02 | — | [FRONTEND_MIGRATION_PLAN.md](FRONTEND_MIGRATION_PLAN.md), ledger [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md). Local commits only; nothing pushed |
| 4 | Backend modularization | Pending | — | — | |
| 5 | Shared contracts & monorepo | Pending | — | — | |
| 6 | Final validation & cleanup | Pending | — | — | |

## Phase 1 deliverables

| Document | Status |
|---|---|
| [CURRENT_ARCHITECTURE.md](CURRENT_ARCHITECTURE.md) | Done |
| [ARCHITECTURE_AUDIT.md](ARCHITECTURE_AUDIT.md) | Done |
| [TARGET_ARCHITECTURE.md](TARGET_ARCHITECTURE.md) | Done |
| [DEPENDENCY_ANALYSIS.md](DEPENDENCY_ANALYSIS.md) | Done |
| [DEPENDENCY_RULES.md](DEPENDENCY_RULES.md) | Done |
| [FILE_MIGRATION_MAP.md](FILE_MIGRATION_MAP.md) | Done |
| [BASELINE_VALIDATION.md](BASELINE_VALIDATION.md) | Done |
| [RISK_ASSESSMENT.md](RISK_ASSESSMENT.md) | Done |
| [PILOT_FEATURE_PROPOSAL.md](PILOT_FEATURE_PROPOSAL.md) | Done |
| [MIGRATION_PLAN.md](MIGRATION_PLAN.md) | Done |
| Superseded banners on the 5 older `docs/architecture` files | Done |

## Baseline metrics (trend these per batch)

| Metric | Phase 1 baseline | After Phase 2 | Target | After P3-B1 | After P3-B2 |
|---|---|---|---|---|---|
| Frontend type errors (frontend files only) | 65 | 65 (identical set) | 0 | **0** (`npm run type-check`) | **0** |
| Frontend type errors reported by root `tsc` (scope bug) | 6,549 | unchanged (tsconfig not touched) | n/a after the tsconfig fix | **0** (tsconfig scoped to the frontend) | 0 |
| Vitest failing files / tests | 2 / 2 (of 419 / 3,118) | 2 / 2 (of 422 / 3,147) | 0 | **0 / 0** (of 422 / 3,164; 1 file skipped) | **0 / 0** (of 422 / 3,164; 1 skipped) |
| Backend jest failing suites / tests (perf test excluded) | 8 / 80 (of 169 / 1,731), all stale or harness | 8 / 80 (of 172 / 1,775) | 0 | 0 / 0 of the 164 suites CI runs (1,659 tests); the 8 known suites + perf test excluded in CI and listed there | not re-run (no backend change) |
| Backend perf test (alone) | 24 / 48 failing (harness H1) | not re-run (pilot doesn't touch it) | 0 | not re-run | not re-run |
| Backend `src/tests` suites that compile | 0 / 4 | 0 / 4 | 4 / 4 (or replaced) | 0 / 4 | 0 / 4 |
| E2E Chromium, seeded: failed / skipped | 7 / 33 (of 128) | 9 pre-existing + 0 new / 29 (of 130; developments also seeded) | 0 / by-design skips only | not run (next full run after B4) | not run (next after B4) |
| E2E mobile, seeded: failed / skipped | 4 / 35 (of 128) | 4 / 35 (of 130) | 0 / by-design skips only | not run (next full run after B4) | not run (next after B4) |
| CI `main` status | failing at frontend type-check; builds skipped | unchanged | green, with tests | `ci.yml` now runs type-check, lint, boundaries, vitest and jest (not yet run on GitHub: nothing pushed) | unchanged (nothing pushed) |
| Raw `fetch` calls to our API | ~85 | ~71 (−14: blog, admin article manager, home news) | 0 | not re-counted (the second HTTP stack is gone) | — |
| Importers of `services/apiService.ts` | 51 | 51 | 0 | not re-counted | — |
| Importers of `context/AppContext.tsx` | 111 | 111 | 0 | not re-counted | — |
| Query key factories outside the owning feature / literal keys | 28 / 46 | 28 / 40 (blog's 6 literal keys moved into `articleKeys`) | 0 / 0 | — | — |
| Feature pairs that import each other | 12 | 12 | 0 | — | — |
| `../../../` or deeper imports | 395 | ~395 (blog uses at most `../../`) | 0 | — | — |
| Imports from legacy root folders (statements, `src`→root) | ~735 | ~733 (blog: 1 listed exception, UserAvatar) | 0 | — | — |
| Backend controllers importing models | 74 / 91 | 74 / 91 legacy; 0 / 2 in `modules/content` | 0 in migrated modules | — | — |
| Route files with inline DB queries | 7 | 4 (articleRoutes and newsRoutes removed; adminRoutes' content block removed) | 0 | — | — |
| `console.*` in backend non-test code | 52 | 52 (none in the module) | 0 | — | — |

## Decision log

| # | Decision | Status | Date | — |
|---|---|---|---|
| D1 | Pilot = Blog & News (`backend/src/modules/content`, `src/features/blog`) | **Applied** (Phase 2 authorised by the user) | 2026-12-02 |
| D2 | Older `docs/architecture/*` get a superseded banner; deletion in Phase 6 | Applied (banner only); deletion awaiting approval | 2026-12-01 |
| D3 | Security findings S1–S5 handled as a separate hotfix batch before Phase 2 | **Awaiting approval** | 2026-12-01 |
| D4 | No monorepo now; `contracts/` folder in Phase 5 | **Awaiting approval** | 2026-12-01 |
| D5 | Keep express-validator (no zod); no new runtime dependencies | Applied in the pilot: no new dependencies; validation as pure domain functions (express-validator chains would have changed 400 responses) | 2026-12-02 |
| D6 | Boundary checks by a repo script first; ESLint decision in Phase 3 | Applied: `scripts/check-boundaries.mjs`; ESLint added, scoped to migrated code ([ADR-0004](decisions/ADR-0004-eslint-scoped.md)) | 2026-12-02 |
| D7 | Add vitest + jest to CI; optional test gate on `deploy.yml` | CI part **applied** in P3-B1 (user decision); `deploy.yml` not touched | 2026-12-02 |
| D8 | `fastdl.mongodb.org` allowed in the "Development" cloud environment so backend tests can run | Applied (user approved the environment change) | 2026-12-01 |
| D9 | Triage the 8 failing backend suites as real bug vs stale test | **Done** (read-only): all stale or harness; no product bug found ([baseline §2.3](BASELINE_VALIDATION.md#23-backend-failures-8-suites-80-tests-pre-existing-triaged)). Fixing them (H1, H2, the stale billing suites) is proposed for the Phase 2 gates, **awaiting approval** | 2026-12-01 |
| D10 | Follow-up validation of the Phase 1 gaps (perf test, `src/tests`, functions, E2E seeded and mobile, Mermaid, S1/S4 probes) | Done | 2026-12-01 |
| D11 | Lazy pages get their own `<Page>.page.ts` entry; `index.ts` exports no pages | Applied (keeps chunks separate) | 2026-12-02 |
| D12 | Intended behaviour changes C1–C5 in the pilot (view counter now works, no 4xx retries, admin saves refresh the public cache, cleanup without a body, string-only filters) | Applied; **needs your acknowledgement**. Production blog view counts will start rising once deployed | 2026-12-02 |

## Shim register

| Old path | New path | Added in | Importers left | Removed in |
|---|---|---|---|---|---|
| *(none)* | | | | |

The pilot updated every consumer directly, so no re-export shims were needed.

## Batch log

| Batch | Phase | Commit | Files | Result | Notes |
|---|---|---|---|---|---|---|
| P1 docs | 1 | `1aac624` | 16 docs | Pushed to `refactor/modular-architecture` | |
| 2.1 Characterization tests + boundaries | 2 | `51e4e86` | 4 | 21 contract + 11 UI tests green on the old code | |
| 2.2 Backend `modules/content` | 2 | `aa8fc19` | 26 | Contract tests unchanged and green; +23 unit tests | 3 old files removed |
| 2.3–2.4 Frontend `features/blog` | 2 | `87ec356` | 46 | Characterization green (one intended change); +15 domain tests; build and chunks OK | Admin article manager moved into blog |
| 2.5 Enforcement, E2E, docs | 2 | `e90dcf2` | ~10 | `check:boundaries` OK; blog E2E 2/2 on both browsers; full suites match the baseline | |
| P3-B1a Type errors, one HTTP stack, dead layer | 3 | `8b34452` | 116 | type-check 0; vitest 0 failing (+19 tests from 2 harness fixes) | 53 dead files deleted |
| P3-B1b ESLint, `src/infrastructure/`, CI, docs | 3 | `36bfb18` | 186 | type-check 0; lint clean; boundaries OK; vitest 422/422 files; jest (CI selection) 164/164; build OK | See below |
| P3-B2 Tier A sweep | 3 | (this commit) | ~300 | type-check 0; lint clean; boundaries OK (46 modules); vitest 422/422 files; build OK, bundle unchanged; 59-route smoke 0 errors | 41 dead files deleted; `onboarding` removed |

## Phase 3 — current state (resume here)

**Done (B1):**
- `tsconfig.json` scoped; `npm run type-check` reports 0 errors.
- ESLint 9 flat config (`eslint.config.mjs`), scoped to `MIGRATED`: `src/features/blog`, `src/features/map/measurement` and `src/infrastructure`.
- `src/infrastructure/{api,monitoring,realtime,storage}`: moved with `scripts/move-module.mjs`; no shims. The infrastructure code is typed with no `any`. The HTTP client is exempt from the raw-`fetch` rule only.
- `src/data` and `src/domain` removed.
- `ci.yml` runs type-check, lint and `check:boundaries`. New `test-frontend` job (vitest) and `test-backend` job (jest, mongod cache, 9 known-broken suites excluded and listed with reasons).
- Docs: `FEATURE_INVENTORY.md` (+ `scripts/feature-inventory.mjs`), `FRONTEND_MIGRATION_PLAN.md`, `decisions/` ADR-0001…0005.

**Build after B1** (same method for both commits: sum of the JS sizes Vite reports):

| | Phase 2 commit `e90dcf2` | After B1 |
|---|---|---|
| Total JS | 17,548.2 kB, 242 chunks | 17,544.9 kB, 243 chunks |
| `BlogPage.page` | 40.10 kB | 40.10 kB |
| Prerender | | 285 files, 152 sitemap URLs |
| PWA precache | | 252 entries |

The 15,143.8 kB in PILOT_IMPLEMENTATION.md was measured another way and is not comparable.

**Done (B2), Tier A for every feature:**
- 44 curated `index.ts` files (re-exports only, no `export *`) and 65 `*.page.ts` / `*.lazy.ts` entries. The codemod rewrote 379 imports in 161 files; the router, `routePreload` and `App.tsx` use the entries.
- Production code has 0 deep cross-feature imports (210 remain in tests, which are exempt). `functions/` and `scripts/` keep their path imports (they run without Vite).
- Enforcement: ESLint `boundaries/dependencies` on every feature, index rules, `react-hooks` plugin (errors on MIGRATED); `check:boundaries` covers 46 modules.
- `vite.config.ts`: feature indexes are side-effect free ([ADR-0006](decisions/ADR-0006-curated-public-entries.md)); chunk names drop `.page`/`.lazy`; legal `manualChunks` rules match the entry files.
- 41 dead files deleted (the old `src/features/index.ts`, `onboarding`, legacy components/utils/hooks); 4 unused `promotions` exports pruned. Every remaining legacy root file is classified in FEATURE_INVENTORY.md (82 files: 15 belong to one feature, 46 shared, 21 app shell).
- Test harness only: the global Sentry mock and the `react-i18next` mocks were completed (barrels load more of the graph); no assertion changed.

**Build after B2:** total JS 17,543.6 kB (B1 17,544.9 kB), main entry 204,791 B (B1 204,798 B), the same eager preloads, 285 prerendered files, 152 sitemap URLs, 251 precache entries (one chunk fewer), CSS 655.15 → 648.09 kB (classes used only by deleted files). The vitest import phase grew from ~56 s to ~84 s; the whole run is ~153 s.

**Next:** B3, low-risk standalone tools (Tier B): `calculators`, `valuation`, `room-styler`, `videos`, `comparison`, `guides`, `legal`, `hints` + `achievements`.

**Then:** B4–B9 per FRONTEND_MIGRATION_PLAN.md.

**Open items:**
- Merging the two socket clients (B7).
- The `filterStore` mention in `CLAUDE.md` is stale (that file was unused and is deleted); fix it in B9.
- Validation rules:
  - never run vitest, jest or E2E at the same time (memory);
  - E2E uses placeholder secrets as env vars only.
