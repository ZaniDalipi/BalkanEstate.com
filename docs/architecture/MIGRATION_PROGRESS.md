# Migration Progress — BalkanEstateAI

> Update this file in every migration PR: the phase status, the batch row, shims, and baseline numbers.

## Phases

| Phase | Name | Status | Started | Completed | Notes |
|---|---|---|---|---|---|
| 1 | Repository audit & architecture plan | **Current: in review** | 2026-12-01 | — | Documentation only; awaiting approval of the decisions below |
| 1.5 | Security hotfix batch *(proposed, outside the six phases)* | Proposed | — | — | Needs separate approval ([plan](MIGRATION_PLAN.md#phase-15--security-hotfix-batch-proposed)) |
| 2 | Pilot feature implementation (Blog & News + quality gates) | Pending | — | — | |
| 3 | Frontend modularization | Pending | — | — | |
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

| Metric | Phase 1 baseline | Target |
|---|---|---|
| Frontend type errors (frontend files only) | 65 | 0 |
| Frontend type errors reported by root `tsc` (scope bug) | 6,549 | n/a after the tsconfig fix |
| Vitest failing files / tests | 2 / 2 (of 419 / 3,118) | 0 |
| Backend jest failing suites / tests (perf test excluded) | 8 / 80 (of 169 / 1,731), all stale or harness | 0 |
| Backend perf test (alone) | 24 / 48 failing (harness H1) | 0 |
| Backend `src/tests` suites that compile | 0 / 4 | 4 / 4 (or replaced) |
| E2E Chromium, seeded: failed / skipped | 7 / 33 (of 128) | 0 / by-design skips only |
| E2E mobile, seeded: failed / skipped | 4 / 35 (of 128) | 0 / by-design skips only |
| CI `main` status | failing at frontend type-check; builds skipped | green, with tests |
| Raw `fetch` calls to our API | ~85 | 0 |
| Importers of `services/apiService.ts` | 51 | 0 |
| Importers of `context/AppContext.tsx` | 111 | 0 |
| Query key factories outside the owning feature / literal keys | 28 / 46 | 0 / 0 |
| Feature pairs that import each other | 12 | 0 |
| `../../../` or deeper imports | 395 | 0 |
| Imports from legacy root folders (statements, `src`→root) | ~735 | 0 |
| Backend controllers importing models | 74 / 91 | 0 in migrated modules |
| Route files with inline DB queries | 7 | 0 |
| `console.*` in backend non-test code | 52 | 0 |

## Decision log

| # | Decision | Status | Date |
|---|---|---|---|
| D1 | Pilot = Blog & News (`backend/src/modules/content`, `src/features/blog`) | **Awaiting approval** (defaulted to the recommendation) | 2026-12-01 |
| D2 | Older `docs/architecture/*` get a superseded banner; deletion in Phase 6 | Applied (banner only); deletion awaiting approval | 2026-12-01 |
| D3 | Security findings S1–S5 handled as a separate hotfix batch before Phase 2 | **Awaiting approval** | 2026-12-01 |
| D4 | No monorepo now; `contracts/` folder in Phase 5 | **Awaiting approval** | 2026-12-01 |
| D5 | Keep express-validator (no zod); no new runtime dependencies | **Awaiting approval** | 2026-12-01 |
| D6 | Boundary checks by a repo script first; ESLint decision in Phase 3 | **Awaiting approval** | 2026-12-01 |
| D7 | Add vitest + jest to CI; optional test gate on `deploy.yml` | **Awaiting approval** (the deploy gate changes deploy behaviour) | 2026-12-01 |
| D8 | `fastdl.mongodb.org` allowed in the "Development" cloud environment so backend tests can run | Applied (user approved the environment change) | 2026-12-01 |
| D9 | Triage the 8 failing backend suites as real bug vs stale test | **Done** (read-only): all stale or harness; no product bug found ([baseline §2.3](BASELINE_VALIDATION.md#23-backend-failures-8-suites-80-tests-pre-existing-triaged)). Fixing them (H1, H2, the stale billing suites) is proposed for the Phase 2 gates, **awaiting approval** | 2026-12-01 |
| D10 | Follow-up validation of the Phase 1 gaps (perf test, `src/tests`, functions, E2E seeded and mobile, Mermaid, S1/S4 probes) | Done | 2026-12-01 |

## Shim register

| Old path | New path | Added in | Importers left | Removed in |
|---|---|---|---|---|
| *(none yet)* | | | | |

## Batch log

| Batch | Phase | PR | Files | Result | Notes |
|---|---|---|---|---|---|
| *(none yet)* | | | | | |
