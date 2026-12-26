# Migration Progress — BalkanEstateAI

> Update this file in every migration PR: the phase status, the batch row, shims, and baseline numbers.

## Phases

| Phase | Name | Status | Started | Completed | Notes |
|---|---|---|---|---|---|---|
| 1 | Repository audit & architecture plan | Done | 2026-12-01 | 2026-12-01 | Docs commit `1aac624` (pushed to `refactor/modular-architecture`) |
| 1.5 | Security hotfix batch *(proposed, outside the six phases)* | **Partly applied**: S1, S2, S5 | — | — | S1 and S2 fixed in Phase 4 as commits of their own (`4d774ee`, `42583d9`), S5 after it (`99c92e02d`). S3 and S4 still need approval; P1 and S4 wait until payments are switched on ([plan](MIGRATION_PLAN.md#phase-15--security-hotfix-batch-proposed)) |
| 2 | Pilot feature implementation (Blog & News) | **Done: in review** | 2026-12-02 | 2026-12-02 | [PILOT_IMPLEMENTATION.md](PILOT_IMPLEMENTATION.md). Local commits only. The planned CI and test-harness gates are not done (out of the authorised pilot scope): see D7, D9 |
| 3 | Frontend modularization | **Done except one item** (B1–B9; open: the session/listing state still in `AppContext`) | 2026-12-02 | — | [FRONTEND_MIGRATION_PLAN.md](FRONTEND_MIGRATION_PLAN.md), ledger [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md). Pushed to `refactor/modular-architecture` up to `82e255981` (2026-12-25); later commits local |
| 4 | Backend modularization | **Structure done, layers partial** | 2026-12-24 | — | All code is in 24 modules with enforced boundaries; 494 old imports still break a layer or ownership rule. [Phase 4](#phase-4--current-state-resume-here), [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md). |
| 5 | Shared contracts & monorepo | **Done**: batches 1–3 (contracts, one definition of each shared type, development-time response checks) | 2026-12-25 | — | Contracts in `backend/src/contracts/`, no workspaces ([ADR-0011](decisions/ADR-0011-contracts-in-backend-no-workspaces.md)). [Phase 5](#phase-5--shared-contracts) |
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

| Metric | Phase 1 baseline | After Phase 2 | Target | After P3-B1 | After P3-B2 | After P3-B3 | After P3-B4 |
|---|---|---|---|---|---|---|---|
| Frontend type errors (frontend files only) | 65 | 65 (identical set) | 0 | **0** (`npm run type-check`) | **0** | **0** | **0** |
| Frontend type errors reported by root `tsc` (scope bug) | 6,549 | unchanged (tsconfig not touched) | n/a after the tsconfig fix | **0** (tsconfig scoped to the frontend) | 0 | 0 | 0 |
| Vitest failing files / tests | 2 / 2 (of 419 / 3,118) | 2 / 2 (of 422 / 3,147) | 0 | **0 / 0** (of 422 / 3,164; 1 file skipped) | **0 / 0** (of 422 / 3,164; 1 skipped) | **0 / 0** (of 437 / 3,255; 1 skipped) | **0 / 0** (of 446 / 3,322; 1 skipped) |
| Backend jest failing suites / tests (perf test excluded) | 8 / 80 (of 169 / 1,731), all stale or harness | 8 / 80 (of 172 / 1,775) | 0 | 0 / 0 of the 164 suites CI runs (1,659 tests); the 8 known suites + perf test excluded in CI and listed there | not re-run (no backend change) | not re-run (no backend change) | not re-run (no backend change) |
| Backend perf test (alone) | 24 / 48 failing (harness H1) | not re-run (pilot doesn't touch it) | 0 | not re-run | not re-run | not re-run | not re-run |
| Backend `src/tests` suites that compile | 0 / 4 | 0 / 4 | 4 / 4 (or replaced) | 0 / 4 | 0 / 4 | 0 / 4 | 0 / 4 |
| E2E Chromium, seeded: failed / skipped | 7 / 33 (of 128) | 9 pre-existing + 0 new / 29 (of 130; developments also seeded) | 0 / by-design skips only | not run (next full run after B4) | not run (next after B4) | not run (next after B4) | **9 / 29** (of 130): the same 9 pre-existing failures, 0 new |
| E2E mobile, seeded: failed / skipped | 4 / 35 (of 128) | 4 / 35 (of 130) | 0 / by-design skips only | not run (next full run after B4) | not run (next after B4) | not run (next after B4) | **5 / 35** (of 130): the 4 pre-existing + 1 flaky (phone sheet, see B4 notes), 0 new |
| CI `main` status | failing at frontend type-check; builds skipped | unchanged | green, with tests | `ci.yml` now runs type-check, lint, boundaries, vitest and jest (not yet run on GitHub: nothing pushed) | unchanged (nothing pushed) | unchanged (nothing pushed) | unchanged (nothing pushed) |
| Raw `fetch` calls to our API | ~85 | ~71 (−14: blog, admin article manager, home news) | 0 | not re-counted (the second HTTP stack is gone) | — | — | — |
| Importers of `services/apiService.ts` | 51 | 51 | 0 | not re-counted | — | — | 36 (B4: contact, inquiries and saved off it) |
| Importers of `context/AppContext.tsx` | 111 | 111 | 0 | not re-counted | — | — | 88 |
| Query key factories outside the owning feature / literal keys | 28 / 46 | 28 / 40 (blog's 6 literal keys moved into `articleKeys`) | 0 / 0 | — | — | `roomStylerKeys` moved into room-styler; videos' literal preview key → `videoKeys` | `openHouseKeys`, `listingEventKeys` moved into their features; saved keys only in `saved/data/savedKeys`; dead `propertyKeys.favorites` removed |
| Feature pairs that import each other | 12 | 12 | 0 | — | — | — | — |
| `../../../` or deeper imports | 395 | ~395 (blog uses at most `../../`) | 0 | — | — | — | — |
| Imports from legacy root folders (statements, `src`→root) | ~735 | ~733 (blog: 1 listed exception, UserAvatar) | 0 | — | — | B3 features: only the listed `TRANSITIONAL_LEGACY` files | B4 features: only the listed `TRANSITIONAL_LEGACY` files |
| Backend controllers importing models | 74 / 91 | 74 / 91 legacy; 0 / 2 in `modules/content` | 0 in migrated modules | — | — | — | — |
| Route files with inline DB queries | 7 | 4 (articleRoutes and newsRoutes removed; adminRoutes' content block removed) | 0 | — | — | — | — |
| `console.*` in backend non-test code | 52 | 52 (none in the module) | 0 | — | — | — | — |

## Decision log

| # | Decision | Status | Date | — |
|---|---|---|---|
| D1 | Pilot = Blog & News (`backend/src/modules/content`, `src/features/blog`) | **Applied** (Phase 2 authorised by the user) | 2026-12-02 |
| D2 | Older `docs/architecture/*` get a superseded banner; deletion in Phase 6 | Applied (banner only); deletion awaiting approval | 2026-12-01 |
| D3 | Security findings S1–S5 handled as a separate hotfix batch before Phase 2 | S1 and S2 applied 2026-12-24 under the Phase 4 brief (critical fixes as isolated commits); S3–S5 **awaiting approval** | 2026-12-01 |
| D4 | No monorepo now; `contracts/` folder in Phase 5 | **Applied** in Phase 5 (plan approved 2026-12-25), with the folder in `backend/src/contracts/` ([ADR-0011](decisions/ADR-0011-contracts-in-backend-no-workspaces.md)) | 2026-12-25 |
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
| P3-B2 Tier A sweep | 3 | `a41865a` | ~300 | type-check 0; lint clean; boundaries OK (46 modules); vitest 422/422 files; build OK, bundle unchanged; 59-route smoke 0 errors | 41 dead files deleted; `onboarding` removed |
| P3-B3 Standalone tools, Tier B | 3 | `e0faa97`, `75b806a`, `9029858`, `4f168d3`, `1bb0526`, `be54b20`, `3636ce7`, `5e82312`, `441ab11`, `e6cd5c8`, (docs) | ~170 | type-check 0; lint clean; boundaries OK (10 layered modules); vitest 437 files / 3,255 tests, 0 failing; build OK, bundle −0.3 kB; 59-route smoke 0 errors | 1 dead file deleted (`tiktokLinkResolver`); unused exports, barrels and dead navigate-by-view code removed |
| Privacy preload fix | 3 | `efc4c9b` | 2 | build: −52 kB downloaded up front; smoke 0 errors | see "Fixed after B3" |
| P3-B4 Engagement, Tier B | 3 | `5e8ccd8`, `5b034a9`, `1fbcb7f`, `7cae479`, `bc54a5b`, `1e4c1d1`, `f6a5cfa`, `46e0664`, `943ce61`, (docs) | 217 | type-check 0; lint clean; boundaries OK (17 layered modules); vitest 446 files / 3,322 tests, 0 failing; build OK; 59-route smoke 0 errors; signed-in pass 17/17; E2E: no new failure | saved state left `AppContext`; dead saved hooks, `useFavorites`, `propertyKeys.favorites` and `sendAreaSearchInquiry` deleted |
| P3-B5a Business directory, Tier B | 3 | `6a49e8801`, (refactor + docs) | ~120 | type-check 0; lint clean; boundaries OK (18 layered modules); vitest 450 files / 3,344 tests, 0 failing; build OK (−29 kB JS); 59-route smoke 0 errors; signed-in pass 20/20 | Create and Edit forms merged into one; `MyBusinessListings` moved in; barrels removed |
| P3-B5b Agencies, agents, agency dashboard, credentials, Tier B | 3 | `ede3d102d`, `7892d1a7d` (tests), `2685ed14f`, `df8888dcf`, `bcc6b61cb`, `3bf6b233d`, `e26e1eba0`, `90ae4e044`, `78bc68783`, `2a6797b26`, (docs) | ~500 | type-check 0; lint clean; boundaries OK (22 layered modules); vitest 475 files / 3,548 tests, 0 failing; build OK (entry −1.5 kB); 59-route smoke 0 errors; signed-in pass 9/9; targeted E2E: no new failure | `leaveAgency` once; agencies ↔ dashboard cycle broken; 7 big files split; `AgentLicenseModal` and 4 agency dialogs moved in |
| P3-B5c Account (new feature), Tier B | 3 | `2d1567f0e` (tests), `6d6c0097d` (tabs to their owners), (refactor + docs) | ~150 | type-check 0; lint clean; boundaries OK (23 layered modules); vitest 481 files / 3,686 tests, 0 failing; build OK (entry +4.6 kB, up-front download −19 kB); 59-route smoke 0 errors; signed-in pass 20/20; targeted E2E: no new failure | 17 raw fetches onto the HTTP client; `MyAccountPage` 2,409 → 68 lines; 4 tabs moved to their owners; dead `DeleteAgencySection` and join-by-code removed |
| P3-B6c Search, Tier B | 3 | `edacbd1b3`, `e96f8519d` (tests), `e0120f081`, `4b6966d41`, `b9e6a9f85`, `af5962138`, `bf47a8593`, `82bf8dd30`, `354b4c0bf`, (docs) | ~200 | type-check 0; lint clean; boundaries OK (26 layered modules); vitest 504 files / 3,933 tests, 0 failing; build OK (entry and up-front +3 B); 59-route smoke 0 errors | 6 giant files split; 4 dead files deleted; build re-export warnings 3 → 2 |
| P3-B6d Rental + villas, Tier B | 3 | `ab0aa3e53`, `6b1f2feee`, `9dc75c6b1`, `79f6ba446`, `74e56ebca` (tests), `bea77b40b`, `2917933ae`, `8fc44abff`, `1c3374d61`, `c8f03aa68`, `718c973f0`, `9b086f93c`, `6b3305f1d`, `8c95b426a`, `24fe03345`, `865a72069`, `8304d1459`, `71a49e579`, `48dccef73`, (docs) | ~250 | type-check 0; lint clean; boundaries OK (28 layered modules); vitest 523 files / 4,062 tests, 0 failing; build OK (entry and up-front +150 B); 59-route smoke 0 errors; villas page loads on desktop and phone with no page error | 10 giant files split; listing search shared with search; requests through the HTTP client; build re-export warnings 2 → 0 |
| P3-B6e Seller, Tier B | 3 | `bfe1dc3a4`, `767353c99`, `5cbfdc2b2`, `71bf7e5fb`, `0d80c3251`, `1ff7a66e0`, `1a802a25b`, `4cb1c04e9`, `054456d90` (tests), `0d19296d0`, `2294a498f`, `c6fa377f4`, `241a06c47`, `5dc9c8839`, `6113e80ff`, `d0393da78`, `87ec16fdd`, `d074ba8f5`, `782127ac6`, `a1ef8603f`, `c0301b79d`, (docs) | ~300 | type-check 0; lint clean; boundaries OK (29 layered modules); vitest 539 files / 4,333 tests, 0 failing; build OK (entry +94 B, up-front −33 B); 59-route smoke 0 errors | 11 big files split (`useListingForm` 1,898 → 255); seller-only legacy UI moved in; `sellerKeys`; B6 done |
| P3-B7a Listing sources, Tier B | 3 | `d69e5bb98` (tests), `c2e33a6d6`, `3aa7ab9c1`, `00cc1b154`, `2310a8be7`, (docs) | ~90 | type-check 0; lint clean; boundaries OK (30 layered modules); vitest 545 files / 4,379 tests, 0 failing; build OK (entry +1,089 B, up-front +775 B); 59-route smoke 0 errors; signed-in feeds pass | one socket for the app (`useSocket` deleted); wizard, progress window, dock, context and feeds hook split |
| P3-B7b Map, Tier B | 3 | `0f65db19b`, `6bf00bb50`, `62a4961e2`, (docs) | ~250 | type-check 0; lint clean; boundaries OK (31 layered modules); vitest 546 files / 4,395 tests, 0 failing; build OK (entry −154 B, up-front −437 B); 59-route smoke 0 errors | map layered; app-wide sheet, Escape and polygon helpers moved to `src/shared`; third-party map requests in `data/`; 11 dead map files deleted |
| P3-B7c Developments, targeted Tier B | 5 | `dd11f7f73`, `71f70da2e`, `d4b74509b` (tests), `5abc975ce`, (docs) | ~600 (mostly moves) | type-check 0; lint clean; boundaries OK (32 layered modules); vitest 548 files / 4,414 tests, 0 failing; build OK (entry −3 B, up-front −3 B); 59-route smoke 0 errors | developments layered and registered; its 3-file cycle gone; pure editor/pan-zoom rules in `domain/`; `FollowCard` split |

| Merge of `origin/main` (80 commits) into the branch | — | (merge commit) | 638 files from main | type-check 0; lint clean; boundaries OK (33 layered modules, `financing` added); vitest 594 files / 4,664 tests, 0 failing; backend content jest 58/58; build OK (entry 217,058 B, up-front 1,849,747 B vs main alone 206,045 / 1,925,608 B; 285 prerendered, 152 sitemap URLs, no re-export warnings); 59-route smoke 0 errors | main's new code placed in the layers (see below) |
| P3-B8a Analytics + view-stats, Tier B | 3 | `7b0b398ed` (tests), (refactor), (docs) | ~60 | type-check 0; lint clean; boundaries OK (34 layered modules); vitest 595 files / 4,683 tests, 0 failing; build OK (entry +49 B, up-front +58 B vs the merge); 59-route smoke 0 errors | view-stats merged into analytics (cycle gone); `AnalyticsPage` 836 → 80; `PropertyRow` 251 → 135 |
| P3-B8b-1 Payments (+ checkout window), Tier B | 4 | `41b6e9f94`, `e47a7a274` (tests), `5bf2ec00e`, (docs) | ~2,700 (old: 1,612 + 563 + 383 + 430 dead config) | type-check 0; lint clean; boundaries OK (35 layered modules); vitest 598 files / 4,740 tests, 0 failing; build OK (entry +71 B, up-front +246 B vs B8a; 285 prerendered, 152 sitemap URLs; no payments code in the eager chunks); 59-route smoke 0 errors | `PaymentWindow` moved in and split (largest file 124 lines); return pages split; dead payment API and `config/paymentConfig.ts` deleted |
| P3-B8b-2 Subscription (+ `SubscriptionManagement`, upgrade cards, expiry dialogs), Tier B | 3 | `d4c7e05e2` (tests), (refactor), (docs) | ~3,100 (old: 2,302 + 400 upgrade cards + 430 expiry) | type-check 0; lint clean; boundaries OK (36 layered modules); vitest 601 files / 4,811 tests, 0 failing; build OK (entry 216,849 B, −329 B; up-front 1,849,704 B, −347 B vs B8b-1; 285 prerendered, 152 sitemap URLs); 59-route smoke 0 errors | `SubscriptionManagement` 2,302 → 77 plus hooks, views and domain; the subscription tab is a lazy chunk |

## Phase 4 — current state (resume here)

**Done (2026-12-24).** Commits `2dcbaef`…`d298285` on `refactor/modular-architecture`.
The code before Phase 4 is `22ebc0b`.

| Batch | Commits | What |
|---|---|---|
| Baseline | `2dcbaef` | 8 suites that CI ignored test today's behaviour again |
| Composition root | `6a4d3e5`, `eb5b21d`, `63820e9` | `server.ts` → `app/`; graceful shutdown; contract snapshots; import cycles cut; 5 dead files removed |
| Shared and infrastructure | `638d14f` | `shared/`, `infrastructure/` |
| Modules | `37b0908`, `135acfa`, `f5bb235`, `95eccae`, `1ef6e8c` | every controller, service, route, model, job and worker into 24 modules |
| Splits | `5571855`, `fac80e4`, `12d1777`, `e6a01d1` | 8 largest controllers, inline route handlers, emails, large services |
| Enforcement | `c5abaff` | boundary check with a shrinking exception list, ESLint |
| Tests | `4916cec` | access control, ownership, agency isolation, sessions, payments, chat |
| Entitlements | `a377b73` | plan rules out of `createProperty` into billing |
| Security, separate | `42583d9`, `4d774ee` | S2, S15, S16; S1 |
| Fix | `bb9f29c` | caption font path in local development, broken by the split |

### Merge with the branch's other work (2026-12-24)
Phase 4 was built beside 11 other commits on this branch (AI text features on Claude, `AppContext` split 3–5b) and merged
with them. In the AI code their logic was kept and this structure decides where it lives:
- `modules/ai` holds their Claude client, prompts and services; its `index.ts` offers only `askForJson` and `isClaudeConfigured`,
  used by `valuation` and `market`. The Gemini text files are gone; `gemini/` is the room styler only.
- The city refresh is in `modules/market/application/cityMarketRefresh.ts`; the environment check in `middleware/security/`.
- Test edits: import paths of the three AI suites; the shared setup points `FRONTEND_DIST_PATH` away from a locally
  built site, which answered unknown URLs with 200 and failed one payments test.
- Validation of the merge: backend `tsc`, lint, boundaries and frontend type-check clean; jest 240 suites / 2,427 tests and
  vitest 700 files / 5,617 tests, 0 failing (one jest test only failed with a built `dist/`, see above); the 574 GET requests
  compared with the branch before the merge: no status differs, bodies differ only where two runs of the same build do.
  E2E: 184 pass, 69 skipped, 6 did not run, 23 fail: the 22 known ones and the tablet pinch test
  (`balkan-explorer.spec.ts:135`), which also fails on both sides of the merge when run alone.

### Module ledger
Counts are lines of `backend-exceptions.json`. "Others' models": the module reads another module's collection.
"Models in controllers": a controller queries by itself. No module is fully clean yet; `geo`, `users` and
`business-directory` are closest, `billing`, `agencies` and `residences` furthest.

| Module | State | Others' models | Models in controllers | Other |
|---|---|---|---|---|
| administration | Moved, layers partial | 20 | 0 | 0 |
| agencies | Moved, layers partial | 44 | 33 | 0 |
| ai | Moved, layers partial | 9 | 0 | 0 |
| analytics | Moved, layers partial | 21 | 6 | 0 |
| billing | Moved, layers partial | 36 | 51 | 0 |
| business-directory | Moved, layers partial | 1 | 1 | 2 |
| content | Moved, layers partial | 1 | 3 | 0 |
| gamification | Moved, layers partial | 4 | 0 | 0 |
| geo | Moved, layers partial | 1 | 0 | 0 |
| identity | Moved, layers partial | 24 | 0 | 1 |
| market | Moved, layers partial | 8 | 6 | 1 |
| media | Moved, layers partial | 7 | 0 | 0 |
| messaging | Moved, layers partial | 6 | 4 | 0 |
| notifications | Moved, layers partial | 6 | 2 | 0 |
| promotions | Moved, layers partial | 19 | 6 | 0 |
| properties | Moved, layers partial | 16 | 14 | 0 |
| property-feeds | Moved, layers partial | 10 | 3 | 0 |
| residences | Moved, layers partial | 43 | 18 | 0 |
| saved-items | Moved, layers partial | 8 | 3 | 0 |
| saved-searches | Moved, layers partial | 12 | 2 | 3 |
| seo | Moved, layers partial | 6 | 0 | 0 |
| users | Moved, layers partial | 3 | 0 | 0 |
| valuation | Moved, layers partial | 14 | 0 | 0 |
| visits | Moved, layers partial | 12 | 1 | 0 |

### Numbers
| | Before | After |
|---|---|---|
| Source files / lines (tests excluded) | 774 / 148,407 | 1,023 / 147,193 |
| Files over 600 lines | 42 | 18 |
| Files over 1,500 lines | 8 | 1 (`emailConfigSeed.ts`, data) |
| Cycles between modules, or files of a module | several | 0, checked |
| Failing backend suites | 10 | 0 |
| Endpoints, models, cron schedules, Swagger paths | 835 / 88 / 30 / 23 | the same |

### Validation (2026-12-24)
| Check | Result |
|---|---|
| Backend `tsc`, backend build, `npm run lint`, `check:boundaries`, frontend type-check | clean |
| Backend jest | 237/237 suites, 2407/2407 tests, 0 failing (before: 212/222 suites, 2,245/2,333 tests); plus `large-dataset-performance` 48/48 |
| Frontend vitest | 697 files / 5,614 tests pass, 1 skipped: as before |
| Frontend build | 285 prerendered pages, 152 sitemap URLs: as before |
| Same database, old build against new: 574 GET requests (287 paths, as visitor and as admin) | no status differs; 548 bodies identical, 26 differ only in fields that also differ between two runs of the old build (dates, counters) |
| Built server: start, SIGTERM | up in 1.7 s (old 1.7 s); exits 0 in 42 ms (old: killed) |
| E2E, Chromium and mobile, 282 tests | 185 pass, 69 skipped, 6 did not run (they follow a failed one), 22 fail. 21 are the known failures after B8; the 22nd (`residence-explorer:232`, owner test that was skipped before) also fails on the old backend. The phone-sheet test is flaky on both |
| `docker compose config` (local file) | valid. Images **not built**: no Docker daemon here. `docker-compose.prod.yml` needs `.env.production` |

Response time, 3,000 listings, one client, median of 50 (old → new ms): listing page 11.8 → 10.2, city and price filter
10.7 → 9.4, text search 22.6 → 17.8, sitemap 34.3 → 32.5. Within noise: no slower, no claim of faster.

**Not verified:** real payment providers, Google and Apple sign-in, R2, push and email delivery, Gemini, video
rendering, Redis-backed rate limits, a production-size database.

### Security fix S5 (2026-12-25)
Local commits, not pushed: `53d662fd3` (8 characterization tests on the old code, green), `99c92e02d` (the fix, with 5
new tests that failed on the old code), `84cc747a1` (test helper).
- The area inquiry and the agent request (both public POSTs) and the pro-buyer recommendations (the last search's
  city and country) put request text into a `$regex`. Each now goes through `escapeRegex`; a place is still found by
  any part of its name, in any case. Intended changes: pattern characters match only themselves, and both routes
  answer 400 (their existing "required" message) when the place is not text. Every other `$regex` and `new RegExp`
  in `backend/src` was checked: escaped, or built from validated or server-side values.
- `getAuthToken` now takes `express.Application` (what `createApp` returns): `payments.test.ts` and identity's
  `sessions.test.ts` did not compile, on the pushed branch too, and now pass (28/28). No assertion changed.
- Validation: backend `tsc` clean; eslint on the three modules clean; `check:boundaries` OK. Backend jest (2 workers):
  241/244 suites, 2,412/2,460 tests; the failures were the two suites above (fixed by the helper) and
  `large-dataset-performance`, whose 100k-listing seed ran past its 600 s hook limit (CI leaves it out; not re-run).
  The 13 tests of the three suites pass. No frontend change, no E2E run.
- Found on the way, not fixed: S20 (the agent-request email puts the visitor's text into HTML unescaped).

### Remaining debt, in the order to do it
1. The open security findings ([AUTHORIZATION_ARCHITECTURE.md](AUTHORIZATION_ARCHITECTURE.md#security-findings)).
   P1 and S4 lose paid orders: fix them before payments are switched on (there are none yet, the user's call,
   2026-12-25). S5 is fixed (below). Next: S3, S20, S17, S18.
2. Controllers that query models (153): `billing` 51, `agencies` 33, `residences` 18. Tests on the old code first.
3. `User` read directly in 143 places: give `users` a few functions (`findUserById`, plan and role reads), then replace by module.
4. Files over 600 lines that mix concerns: `videoGenerationService`, `officialPriceDataService`, `conversationController`,
   `developmentController`, `emailConfigController`, `userListingSourceController`, `cityMarketDigestService`,
   `agencyJoinRequestController`, `agencyReadController`. The others are data tables or schemas.
5. Jobs run in the web process without a lock: one instance only. Several skip no run when the database is down.
6. With your approval, delete `backend/src/tests/` (never ran) and `listingCarryoverService.ts` (only used there).

## Phase 5 — shared contracts

**Batch 1 (2026-12-25), local commits:** `b249cfd94` (1a content, the boundary rules, ADR-0011), `455947f3d` (1b agents
and agencies), `cb0a2230f` (1c the listing), and the docs commit after them. No behaviour change.

- **Where:** `backend/src/contracts/` (`common`, `content`, `agent`, `agency`, `property`): types and `as const` lists
  only. The backend imports them like `shared/`; the web app re-exports them from the feature or `src/shared` file
  that had its own copy, under the old names; `functions/` import them relatively. `check:boundaries` enforces it
  (a contract imports only contracts and no package; the web app, functions and scripts reach into `backend/src` only
  for the contracts and `mediaVariants`). The new rules were shown to flag four deliberately bad imports.
- **One definition now:** article, news and the admin article body; agent (with user, agency, testimonial, score) and
  the agency's public profile; the listing's 17 stored value lists (property type, photo tag, listing type, status,
  rent period, role, promotion tier, construction, parking, space items, furnishing, heating, condition, view,
  energy, orientation, video format), the photo, the populated seller and the listing's core fields.
  `functions/`' `ArticleData`, `AgentData`, `AgencyData` and `PropertyData` are slices of the contracts.
- **Backend lists replaced by the contract's:** `articleRules`, `shared/listing` (property types, photo tags, parking,
  space items), properties' `constructionStatus`, and 12 inline enums of the Property schema.
  `contracts/__tests__/schemaEnums.test.ts` checks 22 schema enums against the contract lists; it passed against the
  unchanged schemas first.
- **Type corrections (no runtime change):** `User.licenseVerificationDate` is a string (ISO), as sent; both copies
  of the web app's `Agency` extend the contract's profile, so each gains the optional fields only the other had.
- **Test edits:** `seo-crawlable-pages.test.ts`'s fixture gets `satisfies PropertyData` (typing only). New tests:
  `schemaEnums.test.ts` (backend), `properties/tests/propertyContract.test.ts` (a contract-shaped listing is a
  `PropertyRecord` and maps).

**Drift found and left as it is (recorded, not changed):**
- ~~`src/shared/types/models.ts` held its own copies of types that differ from the per-domain files and a second
  `UserRole` enum~~: folded in batch 2c.
- The web app's `Agency.type` (`'standard' | 'luxury' | …`) has no API field behind it.
- A listing photo's `tag` is filled with `'other'` by Mongoose; a `lean()` read of an old photo may send none. The web
  app already reads it defensively.

**Validation (2026-12-25, at `cb0a2230f` plus `0fb8c36f1`):**
- Frontend and backend `tsc` clean; `eslint src backend/src` clean; `check:boundaries` OK.
- Vitest: 811 files and 6,307 tests pass, 1 skipped (one new file and test).
- Backend jest (2 workers, the performance test left out as in CI): 243/244 suites, 2,461/2,462 tests, 8 snapshots
  unchanged. The one failure, `type-attributes.test.ts`, parsed the web app's parking list as text; that list is now
  the contract's, so the test was changed to check that both sides use it (`0fb8c36f1`, 11/11; the suite alone was
  re-run, not the whole jest run).
- `npm run build`: 285 prerendered pages, 152 sitemap URLs. Entry 210,389 B and up-front total 1,690,138 B, both
  55 B more than before (the contract lists now in the bundle). Smoke on `vite preview`: 59/59 routes.
- The backend compiled with its own `tsconfig` into a scratch folder: `dist/contracts/*.js` are there, and the
  compiled Property schema loads with the contract's enums. `wrangler pages functions build` compiles.
- Docker: not built. The daemon starts in this container, but an image build here needs the proxy's certificate
  inside the build, which would mean changing the build context. The contracts are inside `backend/`, the context
  both compose files use, so `COPY . .` includes them.
- E2E (seeded local backend, placeholder secrets): 185 passed, 76 skipped, 21 failed. Against the run at
  `82e255981` (22 failed): two residence-explorer tests now pass, and one test failed that passed then:
  `balkan-explorer` "pinches to zoom and drags with one finger once zoomed" (chromium). Run three times alone it
  failed once in three on this code and once in three on `ab80e4fb6` (before Phase 5): a flaky gesture test, not
  this change. The other 20 are the known failures.

**Batch 2 (2026-12-25), local commits:** `25eed6f22` (2a residences and business listings), `7d1edf262` (2b id
formats), `573041fbb` (2c one definition of each shared type), `cdef27810` (2d the full listing and the account's
lists), and the docs commit after them. No runtime change.

- **New contracts:** `residence.ts` (23 value lists from `modules/residences/domain/developments.ts`, the builder's
  social networks, the public residence, building, builder and units summary), `business.ts` (categories, listing
  types, price ranges, payment methods, the directory listing, its page, category summary and create body),
  `ids.ts` (the 24-hex ObjectId and 16-character public id patterns; the README now allows format patterns),
  `user.ts` (roles, sign-in providers, subscription tiers and statuses), and in `property.ts` the full `PropertyDTO`
  with its helper shapes (floor plans, space items, price intervals, rental history, viewing hours, auction).
- **Backend:** the residences domain, the BusinessListing and User schemas, `roleChangePolicy`, `idObfuscation` and
  `validateParams` use the contract lists and patterns (same values). `schemaEnums.test.ts` now checks 54 schema
  enums (residences, directory and User added; nested sub-documents, plain nested objects and string arrays read).
- **Web app:** `developments/domain/types` and `shared/types/businessListing.types` re-export the contract;
  `isPropertyId`, `slug.ts` (imported relatively, because the functions bundle it) and the seller-name check use the
  id patterns; `PropertyRecord` is `PropertyDTO`, with a compile-time check that fails when the client `Property`
  gains a field the contract lacks (tried with a probe field). The `UserRole` enum is checked against `USER_ROLES`
  the same way.
- **`models.ts` folded (2c):** its 30 duplicates of per-domain types are re-exports now; the 9 that had drifted
  (`User`, `Agent`, `Agency`, `AppView`, `AuthModalView`, `PendingSubscription`, `Seller`, `Conversation`,
  `Property`) were merged to the union of both versions in the per-domain file, and `UserRole` is one enum.
- **Functions:** `ResidenceData` and `BusinessData` are slices of the contracts.
- **Type corrections (no runtime change):** the web app's `SubscriptionStatus` gains `grace` and
  `pending_cancellation` (the schema stores them); `Agency.agents` is `Agent[]` (was `any[]`).
- **Test edits:** `villa-property-transform.test.ts` reads its client `Property` fixture as a `PropertyRecord`
  (typing only; the wire type has no `'any'` filter values). New tests: `residenceContract.test.ts`,
  `businessContract.test.ts`.

**Validation (2026-12-25, at `cdef27810`):**
- Frontend and backend `tsc` clean; `eslint src backend/src` clean; `check:boundaries` OK.
- Vitest: 813 files and 6,323 tests pass, 1 skipped. Backend jest (2 workers, the performance test left out):
  244/244 suites, 2,494/2,494 tests, 8 snapshots unchanged.
- `npm run build`: 285 prerendered pages, 152 sitemap URLs; entry 210,405 B and up-front 1,690,154 B (+16 B each).
  Smoke: 59/59 routes. Backend compiled to a scratch folder (`dist/contracts` has the 9 files; the compiled
  Development and Property schemas load with the contract enums). `wrangler pages functions build` compiles.
  Docker: not built (as in batch 1).
- E2E (seeded local backend, placeholder secrets): 186 passed, 76 skipped, 20 failed. Against batch 1's run (21):
  the balkan-explorer pinch test and the residence phone-sheet test passed this time; one test failed that passed
  then, residence-explorer "unit without a listing accepts an inquiry" (chromium). Run four times alone it failed
  three times both on this code and on `221efe857` (before batch 2), against the same backend and data: flaky, not
  this change. The other 19 are the known failures.

**Batch 3 (2026-12-25): development-time response checks.**
- `src/infrastructure/api/contractChecks/`: `contractRules.ts` (how each record is recognised: listing, article,
  agent, user, residence, building, unit, directory listing; and which fields must hold a contract list value or
  match an id pattern), `findContractProblems.ts` (pure walk of a response, capped at 5,000 objects),
  `reportContractProblems.ts` (one `console.warn` per endpoint, field and value; ids in the path become `:id`),
  `checkResponseInDevelopment.ts` (loads the reporter on demand).
- `apiRequest` passes each successful response (after decryption) to it. Runs only in `npm run dev`: production
  builds drop it (the condition is false at build time; the checker's code is not in `dist/`, checked), tests skip
  it, and `VITE_CONTRACT_CHECKS=off` silences it. No runtime change in production.
- Only the runtime parts of the contracts (value lists, id patterns) can be checked; the shapes are checked by the
  compiler. New test: `contractChecks.test.ts` (8 tests).
- **Validation:** `tsc`, eslint, `check:boundaries` clean; vitest 814 files, 6,331 tests pass, 1 skipped;
  `npm run build` 285 pages and 152 sitemap URLs, entry unchanged (210,405 B), up-front +11 B (the empty call).
  Backend unchanged, so jest and E2E were not re-run.
- **Tried on the seeded local backend** (dev server, 12 public pages and a listing page): one finding.
  `GET /api/properties/:id/area-prices` sends the nearby listings' raw database ids (`neighbours[].id`,
  24 hex characters) where every other endpoint sends the 16-character public id. Pages still worked (the listing
  page accepts both). **Fixed after batch 3:** `subject.id` and `neighbours[].id` are public ids now (intended API
  change; `area-prices.test.ts` asserts it); the check is silent on the listing page.
- **E2E after batch 3 and the fix (2026-12-26, at `53baa376e`):** 185 passed, 76 skipped, 21 failed. Against
  batch 2: "unit without a listing accepts an inquiry" passed; two other residence-explorer tests failed ("building
  card opens a building" and the phone-sheet drag test, which also failed in batch 1). Run alone three times each
  with the development check on and with `VITE_CONTRACT_CHECKS=off`, the results were the same both ways: the
  building-card test passed 3/3, the phone-sheet test failed 2/3. The residence explorer's tests are timing
  sensitive; not caused by batch 3. The other 19 are the known failures, and the `id-obfuscation` tests still
  fail as before.
- **Raw database ids removed from the public responses the E2E tests inspect (2026-12-26):** listings' seller
  `agencyId` and residence links (`developmentId`, `buildingId`, `entranceId`, `floorId`, `unitId`), in
  `sanitizeProperty`; the agency leaderboard's agency, owner and agent `_id`s (`agencies/domain/leaderboardIds.ts`),
  which also no longer sends the owner's and agents' e-mail addresses; and the featured cities' `_id`. The agency
  lookup (`GET /api/agencies/:idOrSlug`) now also accepts the public id, so the listing page's agency card still
  opens the agency (checked in the browser). Intended API changes. New tests: `public-ids-in-responses.test.ts`,
  `featured-cities-public-ids.test.ts`. Both `id-obfuscation` E2E tests pass on desktop and mobile now.
  Still sending raw ids, not covered by those tests: the agencies API in general (list, detail, dashboard), which
  the web app addresses by `_id` in many places; changing it is a larger, separate decision.

## Phase 3 — current state

**Non-admin splits, round 1 (2026-12-25).** Commits after `e55768487`: pushed up to `82e255981`; this note's last E2E record is local, not pushed. Each split follows a characterization test written on the old code and committed first (markup snapshots plus the requests and handlers); every snapshot and assertion passes unchanged after the split unless a test edit is listed. Old → new lines of the file that stayed:

| File | Lines | Commits (test, split) | Where the parts went |
|---|---|---|---|
| `blog` `ArticleManagerForm` | 870 → 41 | `d9b9c6299`, `bcb0847be` | `article-form/` (top bar, cover, fields, toolbar, editor, preview, settings, tags), `useArticleForm`, `useArticleEditor`; `domain/articleForm`; the stored article loads with a query (`useAdminArticle`, `articleKeys.adminDetail`), keeping the old load-on-every-open behaviour |
| `property-details` `PropertyInfo` | 1,004 → 46 | `20c7c3d57`, `74d8f918d` | `listing/property-info/` (summary, price, address + directions, type cards, stats, about, details, amenities, visit hours), `usePropertyFacts`, `useAttributeText`; `domain/directions` and more |
| `property-details` `PropertyGallery` | 1,303 → 129 | `26f7e734f`, `a1ad59047` | `listing/gallery/` (17 files: navigation, load state and video hooks; slides, ad, video, street view, floor plan, controls, overlay, mode switch, thumbnails); `domain/videoEmbed`, `domain/gallerySlides` |
| `property-details` `PropertyContact` | 506 → 102 | `135134b57`, `c6f18edef` | `listing/contact/` (quick actions + share, seller card, messengers, rented notice, agency, calculators); `domain/contactLinks` |
| `property-details` `ImageEditorModal` | 435 → 74 | `f21f45b5c`, `ed15f6e27` | `listing/image-editor/` (`usePhotoEditorCanvas`, `useSendAnnotatedPhoto`, toolbar, sent dialog); `domain/photoEditor` |
| `app/layout` `Sidebar` | 481 → 135 | `bd9cdf116`, `46b0ea416` | `layout/sidebar/` (preload, nav image and item, tools, brand, actions, footer, nav items, `useSidebarNavigation`) |
| `agents` `AgentCard` | 397 → 103 | `c3ae8726f`, `806932f56` | `components/card/` (avatar, `useRevealOnScroll`, badges, identity, stats, ranking bar); `domain/agentCard` |
| `agents` `AgentEditModal` | 392 → 156 | `5b4b56f7f`, `5b1d98dc5` | `components/edit/` (basics, contact and social fields, tag input, footer) |
| `achievements` `AchievementsSection` | 773 → 80 | `424fbfe5b`, `cc56041bd` | `components/achievements/` (header, card, medal, empty, form dialog with type picker, text, date and URL fields, `useAchievementForm`); `domain/achievementForm`, `domain/achievementBadge` |
| `map` `MyMeasurements` | 468 → 57 | `260c23765`, `7c4e875d2` | `components/measurements/` (`useMyMeasurements`, header, empty, map + shape, row + edit / delete / summary); `domain/measurementView`; reuses `measureMath`'s formatters (the local copies were identical) |
| `shared` `ui/Animations` | 796 → 8 (re-exports) | `66f3dde22` + `4d99c9eaa`, `0e0448aa5` | `ui/animations/` (classes, observer hook, `Animated`/`FadeIn`/`SlideIn`, `PageTransition`, `AnimatedNumber`, `Skeleton`, global styles, `AnimationProvider`); deleted the unused `useAnimation`, `StaggeredList`, `LoadingSpinner`, `AnimatedList`, `useScrollToTop`, `usePageTransition` and the default export (reference-checked across the repository) |
| `map` `MapFilterControls` | 661 → 37 | `447a1c618`, `ccf8ca7ae` | `components/leaflet-controls/` (readouts, desktop bar + style switch + layer toggles + area actions, phone layers menu + button, phone top bar + options button + area actions); one `GLASS_PANEL_STYLE` for three identical style objects |
| `map` `SunPositionControl` | 687 → 92 | `362543fb0`, `c4f2c79c5` | `components/sun-control/` (`useSunControl`, phone card + panel, desktop summary, direction info, slider, quick times, seasons, compass, icons); `domain/sunCompass` (hour formats, azimuth, compass points, period gradient) |
| `map` `Map3DControls` | 579 → 63 | `cb112e970`, `2a558e10d` | `components/map3d-controls/` (floor panel, floors button, 360° tour button, layer toggles, Sun & Shadows toggle + desktop panel, docked phone bar, bottom actions, shared panel parts; props as `Pick`s of `Map3DControlsProps`); `domain/timelapseSpeed`; the compass point from `sunCompass` |
| `shared` `seo/SEO` | 635 → 149 | `1168b31cf`, `dfff30497` | `seo/seoTypes`, `seoConfig`, `seoUrls` and `schemas/` (listing + video, agency + agent, item list + website, shared parts for the date, rating and offer); the schema builders return `Record<string, unknown>` instead of `any` |
| `contact` `ContactForm` | 327 → 125 | `49052f3bf`, `7cbc00ecd` | `components/contact-form/` (one floating-label text field for name and email, subject, advertising fields + creative upload, message, submit, shared classes); `domain/contactOptions` |
| `agencies` `InvitationCodeModal` | 333 → 88 | `a7653abe1`, `7ec05abef` | `components/join-code/` (`useJoinCodeForm`, type toggle, Pro notice, code field, info, actions); `domain/joinCode` (patterns, type detection, format check as hint ids, when a bad format blocks sending) |
| `agencies` `FeaturedSubscriptionCard` | 356 → 98 | `98a4c2c91`, `bd8b41062` | `components/featured/subscription-card/` (featured without a plan, upgrade card, status header, progress, details, renew prompt, shimmer styles); `domain/featuredPlan` (status colours and icons, date format, period progress, bar and days-left colours) |
| `agencies` `FeaturedSubscriptionDialog` | 339 → 105 | `bbeb44734`, `a83b85261` | `components/featured/purchase-dialog/` (`useFeaturedPurchase`, success, header, loading, duration picker, features, payment notice, coupon field, applied box, actions); `domain/featuredDurations` (durations, built-in plans with the database's overrides, free-coupon rule). The two identical subscribe branches became one |
| `map` `MapAgentAvatar` | 389 → 69 | `4a78fa61a`, `ea4d48d6a` | `components/markers/agent-avatar/` (`useMapAgentAvatar`, panel and its header, preview, stats, nav and footer, toggle button, hint, tier looks); `domain/featuredRotation` |
| `map` `ClimateRiskLayer` | 449 → 49 | `8ceafc75e`, `ef20e1a8b` | `components/climate-risk/` (legend, map bounds hook, fire, rain, OpenWeatherMap, air-quality, Open-Meteo heat and wind layers, wind/heat choice); new `domain/climateOverlays` (legends, temperature intensity, heat gradient, wind colour and size); `ClimateRiskType` now from `domain/mapLayers` (the same union) |
| `map` `markers/MapHelpers` | 433 → removed | `209fbcd65`, `bdb738460` | `components/map-behaviour/` (`FlyToController`, `MapEvents`, `MapDrawEvents`, `invalidateWhenReady` replacing 5 copies, `pointerLatLng` replacing 2); the dead `ZoomBased3DBuildings` and the no-op `ZoomBasedTileSwitch` deleted |
| `home` `effects/glass-cards` | 734 → 61 | `e3cce61ca`, `e5dfe8328` | `effects/stacked-cards/` (card, glass frame, shine, image panel, badges, price, details, stats, texture, header; `statChips`, `useIsMobileWidth` kept at its own 768px); new `domain/stackedCard` (stack size, colours, price, new-listing rule, bottom padding) |
| `home` `effects/elastic-gallery` | 408 → 68 | `e3cce61ca`, `5bebed48b` | `effects/elastic-gallery/` (`useElasticGallery`, panel, photo, content, collapsed label, styles); the types re-exported |
| `home` `villas/ImageStreamHero` | 836 → 124 | `e3cce61ca`, `80bd37839` | `villas/image-stream/` (`useCorridorSlots`, `useCorridorPointer`, `useCardLift`, `corridorCss`, card, button, caption); new `domain/imageCorridor` (path, keyframes, slot pictures, card lift). Test edit, path only: `imageStreamHeroOffscreen` reads `corridorCss.ts` |
| `shared` `ui/liquid-glass-button` | 479 → 108 | `48f31b58e`, `028dc8fab` | `ui/LiquidGlassFilter` (re-exported; App renders it); deleted the unused `LiquidButton`, `GlassFilter`, `liquidbuttonVariants` and `MetalButton` with its helpers (reference-checked) |
| `map` `SunArcAnimation` | 321 → 144 | `3f70095b4` + `e14aaeb10`, `2f335fb43` | new `domain/sunArc` (seasons, declination, sunrise and sunset, solar time, colours, `celestialPosition`); `sun-arc/` rays and moon craters; five map files import the sun maths from the domain. Test fix before the split (`e14aaeb10`): the golden-hour case moved from 16.3 h to 16 h, because 16.3 h is after sunset at 45°N in winter |
| `app` `SplashScreen` | 325 → 114 | `a9e143dbc`, `fc41b9f61` | `app/components/splash/` (logo, aurora, hello greeting with the name, brand reveal) |
| `shared` `ui/LiquidGlassSwitch` | 331 → 113 | `28d2b8f11`, `85400aa6c` | `ui/liquid-glass-switch/` (`switchLayout`: sizes, option widths, pill and orb positions; `useShownValue`; options; orb) |
| `shared` `ConsentBanner` | 305 → 76 | `a314bcb4d`, `42d97c25d` | `components/consent/` (`useConsentBanner`, compact view, settings view, one `CategoryToggle` for three identical rows, styles, language, toggle classes). It had no test before |
| `shared` `layout/FooterCityscape` | 346 → 41 | `ef9292fa7`, `bc61a428b` | `layout/cityscape/` (stars, flag carousel, landmark buildings, walkers, styles) |
| `map` `MeasurementTool` | 775 → 103 | `24126a7bf`, `31698833f` | `components/measurement-tool/` (`useMeasurementTool`, `useMeasurementDrawing`, `useSavedMeasurementLoad`, `useMeasurementSave`, icons, shapes, point markers, panel + readout, save dialog + summary + form); new `domain/measurementTotals`; its own copies of the distance and area maths and labels replaced by `measureMath`'s (identical). It had no test before |
| `map` `markers/MapPropertyMarker` | 1,267 → 28 | `1cf547bf9`, `2cdbb6ce9` | `markers/property-marker/` (marker styles, appearance, simple and detailed icons, icon cache, fly-in icon, popup tiers and types, `usePopupGallery`, `PropertyPopup` → promoted popup with carousel and details, or standard popup; `useEntranceIcons`, `Markers`, `Legend`); new `domain/markerPlacement` (valid coordinates, stacked homes fanned out, fly-in direction and delay). Only the icon cache was tested before |
| `calculators` `useDragSlider` + `TouchSlider` | 448 → 215 and 307 → 144 | `9434bc71d`, `a3933e6b5` | `domain/sliderMath` (quantize, percent and ratio, first-paint offset, track pixels, ratio under the pointer, key targets); `hooks/drag-slider/` (types, `useTrackPosition`, `useHapticTick`, `useFrameCoalescer`, `usePointerRawUpdate`, track style); `components/touch-slider/` (tone, sizes, `useSliderLinger`, `useFocusModality`, bubble, bar, thumb). The commit message gives the old sizes as 420 and 300; they were 448 and 307 |
| `map` `MapComponent` | 407 → 60 | `9434bc71d`, `d3332760d` | `components/map-shell/` (Leaflet defaults, error boundary with its retries, timeout notice, Google view, Leaflet view and controls); `map-behaviour/` `ZoomTracker`, `ZoomSnapAdjuster`, `FitBoundsHandler`. The default pin is now set up just before the Google preload call instead of just after (both when the module loads) |
| `map` `GoogleMapMeasurement` | 383 → 26 | `9434bc71d`, `b171a1d52` | `components/google-measurement/` (props + `SaveDialogProps`, panel with mode toggle, results and actions; portalled save dialog with header, fields, status, actions) |
| `map` `Buildings3DLayer` | 383 → 52 | `9434bc71d`, `e9d19049c` | new `domain/buildingLight` (period of an hour, wall and roof colours); `components/buildings-3d/` (plugin types and sources, canvas read-back patch as a side-effect import, popup HTML, `useBuildingPopup`, `useOsmBuildingsLayer`); the exports stay for the sun control and markers |
| `map` `SelectableCadastreLayer` | 335 → 165 | `9434bc71d`, `eea3f2b38` | new `domain/cadastreRequests` (WFS GetFeature and WMS GetFeatureInfo parameters); `components/cadastre/` (path styles, popup HTML, view edges, WMS lookup, `useCadastreWms`, `useWfsParcels`) |
| `map` `context/HighlightedPropertiesContext` | 318 → 145 | `6dbbff08e`, `41031867e` | new `domain/promotionPriority` (tier scores and colours, urgent bonus, recommendations, one string hash for the rotation slot and the agent's line where there were two identical copies, `isPromotionActive`, `priorityScore`, `rankByPromotion`); `context/useRotationHour`; stepping through the featured listings uses `featuredRotation`'s formulas (the same) |
| `map` `useMapComponent` | 433 → 92 | `6dbbff08e`, `38d5b336f` | `components/map-state/` (the 3D and smooth-zoom styles as a side-effect import, props and the Google switch, `useGoogleMapsFallback`, `useMapLayers`, `useMapCentre`, `useSunShadow`); the returned names are the same (pinned). The Google timeout effect now runs before the layer effects; it only touches its own state |

- `632220766` (before the table): `rental` `useViewingAvailability` loads with a query (`rentalKeys.viewingAvailability`), same request and fallback. Intended change: with the window open it refreshes when the visitor returns to the tab, and reopening shows the last answer while it asks again.
- New unit tests for the new pure rules: `articleFormRules`, `galleryRules`, `contactLinks`, `photoEditor`, `agentCardRules`, `achievementForm`, `measurementView`, `sunCompass`, `timelapseSpeed`, `schemaParts`, `joinCode`, `featuredPlan`, `featuredDurations`, `featuredRotation`, `climateOverlays`, `mapBehaviourHelpers`, `stackedCard`, `imageCorridor`, `sunArc`, `switchLayout`, `measurementTotals`, `markerPlacement`, `sliderMath`, `buildingLight`, `cadastreRequests`, `promotionPriority`.
- Test edits, all stated in their commits: harness only — `scheduleViewingModal.characterization` and `blog/tests/articleForm.test.tsx` render inside a `QueryClientProvider`; `myMeasurements.characterization` waits for the map framing (an effect after the list is drawn; with the split it ran after the assertion in 2 of 12 runs; same expected call, passes on the old and new code).
- `6dbbff08e`: 22 characterization tests on the old code for the last two rows (`useMapComponent` 13, including the Google key path with a stubbed env; `HighlightedPropertiesProvider` 9, with a fake clock); green on the first run, and unchanged, snapshots included, after the splits.
- Validation at `38d5b336f` (after the last two rows): type-check, `eslint src backend/src`, `check:boundaries` clean; vitest 810 files (1 skipped) / 6,306 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 210,334 B and up-front 1,690,083 B, unchanged); 59/59 smoke routes. Full E2E after these two splits at `82e255981`: 0 new failures (recorded below). Not checked in a browser.
- `9434bc71d`: 65 characterization tests on the old code for the slider and map-layer rows (TouchSlider and useDragSlider 17, MapComponent 12, GoogleMapMeasurement 13, Buildings3DLayer 13, SelectableCadastreLayer 10); they pass unchanged, snapshots included, after the splits. Before committing, three of their own assertions were corrected to the old code's real behaviour (an equal props copy rather than the same object, a float edge compared to 10 places, the linger timer counted against the test environment's own timer); no existing test changed.
- Validation at `eea3f2b38` (after the slider and map-layer rows): type-check, `eslint src backend/src`, `check:boundaries` clean; vitest 807 files (1 skipped) / 6,279 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 210,334 B and up-front 1,690,083 B, unchanged against `2cdbb6ce9`: the calculators and the map load lazily); 59/59 smoke routes. Full E2E after these splits at `540c0596f`: 0 new failures (recorded below). Not checked in a browser; the 3D buildings, the cadastre layer and the Google measuring panel need network or a Maps key that this environment does not have.
- Validation at `2cdbb6ce9` (after the property-marker split, all rows of the table done): type-check, `eslint src backend/src`, `check:boundaries` clean; vitest 800 files (1 skipped) / 6,206 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 210,334 B and up-front 1,690,083 B, both −3,783 B against `8b1c8c95b`, not traced to one change, most likely the unused buttons removed from `liquid-glass-button`, which the entry loads for `LiquidGlassFilter`); 59/59 smoke routes. No E2E run. Not checked in a browser.
- Validation at `8b1c8c95b` (after the map-behaviour split): type-check, `eslint src backend/src`, `check:boundaries` clean; vitest 783 files (1 skipped) / 6,113 tests (1 skipped), 0 failing; build OK (entry 214,117 B and up-front 1,693,866 B, unchanged since `7cbc00ecd`); 59/59 smoke routes. The splits after it (the table's rows from `glass-cards` on): type-check, boundaries, lint where ESLint covers the files (`src/features`), and the touched features' tests; the full run at `2cdbb6ce9` is above. No E2E run. Not checked in a browser.
- Validation at `7cbc00ecd` (after the contact form split): type-check, `eslint src backend/src`, `check:boundaries` clean; vitest 770 files (1 skipped) / 6,060 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 214,117 B, −1,324 B, and up-front 1,693,866 B, −1,324 B, against `cc56041bd`; not traced to one change); 59/59 smoke routes. After it: the join-code, featured-card, featured-dialog, promoted-listings helper, climate-risk and map-behaviour splits, each checked with type-check, lint, boundaries and its feature's tests (agencies 17 files, map 65 files / 350 tests). No E2E run. Not checked in a browser.
- Validation (at `cc56041bd`, the achievements split): type-check, `eslint src backend/src`, `check:boundaries` clean; vitest 759 files (1 skipped) / 6,011 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 215,441 B, +6 B; up-front 1,695,190 B, +6 B vs `a1ad59047`); 59/59 smoke routes. The measurements, animations and map-controls splits since then: type-check, lint, boundaries and the touched features' tests only (map 55 files / 308 tests; the shared animation tests). No E2E run. Not checked in a browser.
- Open items found on the way (kept as they were): the building popup and the parcel popup put OSM and cadastre text into HTML without escaping; the 3D buildings layer is rebuilt on every time change, and switching it off and on (or changing the time) while the plugin script loads appends the script again; the cadastre parcels are requested again after each selection (the loader depends on the selection). the article editor empties after Preview or the HTML-source toggle; the directory card's View profile also triggers the card's own click, so it navigates twice; `src/app` and `src/shared` are not covered by ESLint (only `src/features`, `src/infrastructure/api` and the backend are); the locale key `common:ui.animations.loading` is no longer used. The SEO head never writes its `product:price:*`, `og:locality` and `og:country-name` tags: Helmet ignores the Fragment they sit in (pinned by the SEO characterization test). A well-formed invitation code (`AGY-XXXXXX-XXXXXX`, 17 characters) never reads as valid in the join dialog, because the minimum length is 18 (pinned; sending it still works).
- Still over 300 lines outside admin (tests and locales left out; recounted after the last two rows): 35 files. Data and types (leave): `home/domain/villaDestinations` 2,334, `shared/icons/icons` 1,044, `developments/domain/types` 955, `shared/geo/balkanLocations` 831, `shared/types/models` 793, `seoKeywords` 708, `localities` 439, `property.types` 477, `phoneCountryCodes` 327. Legal pages (text): terms, privacy, cookies. Imperative map code (needs browser checks, not jsdom snapshots): `useGoogleMap` 2,203, `use3DMap` 1,596, `BuildingShadowLayer` 797, `clusterZoom` 695, `smoothClusterer` 419, `useShadowTimelapse` 368. Left whole on purpose: `business-directory` `lanyard/team-lanyard-rail` 1,179, vendored from 21st.dev and kept as one file to compare with upstream (its header says so). Other UI and hooks that can follow the same method (characterization in jsdom, then split): none left (the last ones are in the table); plus shared utilities (`validation` 1,189, `subscriptionHelpers` 751, `mediaConfig` 459, `socketService` 444, `httpClient` 358 and similar), which are pure or infrastructure code rather than components.

**Every admin screen loads its data with TanStack queries; two B8h bugs fixed (2026-12-25).** Commits after `404824aa5`, pushed in `9fa38b7bc..38a0556bd`.
- `dd381bf7c` fixes the two B8h open items: the discount-code delete now drops the row from the cached list at once (it stayed until the refetch), and the super-admin claim refreshes the user lists (it invalidated a key no query used). New test `adminCacheFixes.test.tsx`; its two bug cases failed on the old code.
- Effect loads → queries. Where no test covered the screen, a characterization test was written on the old code and committed first; every snapshot and assertion passes unchanged after the change.

  | Screen | Commits (test, change) | Query keys (new unless noted) | Also |
  |---|---|---|---|
  | agency list | `c77ddeb3d` | `agenciesList` (existing) | |
  | agent requests | `ded5192c9` | `agentRequestsList`, `agentRequests()+'stats'` | stats asked once instead of 3 times (test count edited, stated) |
  | activity log | `7a7e5bf62`, `31961f221` | `activityLog` (+page, category, dateRange), `activitySummary`, `activityHeatmap` | one query per tab, enabled by the tab |
  | licence queue | `0c070e985`, `ca447addd` | `licenseQueue` | `usePendingLicenses`, `PendingLicenseRow`; 184 → 68 lines |
  | villa approvals | `40959c62c`, `e307a440c` | `villaApprovals(status)` | `useVillaApprovals`, `VillaApprovalRow`; 178 → 81 |
  | admin property page | `fc447129d` | `propertiesList` (+type, promoted, search) | rows changed in the cache in place, as before |
  | inquiry inbox | `4ee98eb5c`, `3512444f5` | `inquiriesList` (+type, search), `inquiryLists`, `inquiryStats` | `domain/inquiryLabels`; counts load once, not on every page change |
  | business listings | `894aaf94f`, `eabd77e4b` | `businessListingPage(page, search)` | `useBusinessListingAdmin`, row, pager; 247 → 106; Search on another page asks for page 1 only |
  | ad banners | `ff1b41603`, `c464e80a6`, `fc5beb7dc` | `adBannerKeys.all()` = `adminKeys.adBanners()` | form rules → `domain/adBannerForm`; the banner types moved to `src/shared/types/adBanner.types.ts` (promo re-exports them) because admin's domain may not import a feature |
  | how-it-works items | `621fd91a5` | `howItWorksContent` | the form stays its own state |
  | system settings | `a0ab7f141` | `systemSettings` | the form shows defaults + saved + the admin's edits, so a refresh keeps what is typed (new `useSystemSettings.test`) |

- `7e009c957`: the admin panel's gate (`AdminDashboard`) is a pure function, `domain/adminAccess` (unit-tested), read on each render instead of state set in an effect. Intended change: a refusal no longer stays on screen once the token and the admin user have arrived.
- Intended changes common to the query conversions (each commit states its own): the screen refreshes when the admin returns to the browser tab; a failed load is retried before it says so, and its message goes once a later load succeeds; pages and tabs seen in the last 30 s show at once. "Loading" keeps its old meaning per screen (any load running, or the first load only).
- Test edits, all stated in their commits: harness only — the characterization tests of the agency list, agent requests, property page, how-it-works and system settings render inside a `QueryClientProvider` (own cache, no retries); the agent-request stats call count (3 → 1, intended). The villa test gives the screen a stable translator, as the app does (the shared test mock makes a new one per render).
- Validation (at `7e009c957`, then the build and smoke again at `fc5beb7dc`): type-check, `eslint src backend/src`, `check:boundaries` clean (47 public APIs; backend 979 files, no cycles, 494 known exceptions); vitest 743 files (1 skipped) / 5,863 tests (1 skipped): 2 failed under full-suite load and pass alone (`aiSearch` closed deck, known; `useRentalSearch` "writes a choice into the link", new to this list; neither file changed); build OK (285 prerendered, 152 sitemap URLs; entry 215,435 B, unchanged; up-front 1,695,184 B, +209 B vs `4b57fa162`. The first build was +2,211 B: the ad-banner screens ship in the preloaded `promo-slots` chunk, which took in the whole `adminKeys` once the hook imported it; `fc5beb7dc` gives that key its own file); 59/59 smoke routes, both builds. No E2E run: the E2E suite has no admin spec, and the only change outside admin is the type-only banner type move (build and smoke cover it). Not checked signed-in as an admin in a browser.
- Still open: see the list at the end of the next block (the B8h items and the effect loads there are done now). Effect loads outside admin remain, e.g. `subscription` (`useSubscriptionData`, `useAgencyTeam`, tied together by a refresh counter and window events), `rental` `useViewingAvailability`, `notifications` `useNotificationCenter`, `agents` `AgentCard`/`useAgentProfile`, `blog` `ArticleManagerForm`; the map's weather and tile hooks call outside services.

**Every admin file is under 300 lines; the last unlayered `src/` folders are gone (2026-12-25, earlier).** Commits after `9fa38b7bc`, pushed in `9fa38b7bc..38a0556bd`.
- `b367dd1b9` + `c1f7402cc`: `src/components`, `src/hooks`, `src/context`, `src/utils`, `src/lib` (101 files) moved to their owners: one feature's code into that feature (the listing parts into `property-details/presentation/components/listing`, map markers and dock into `map`, the out-of-area banner into `search`, the home scroll effects into `home`, the lanyard rail into `business-directory`, the slider into `calculators`, the shadcn button into `developments`); code several places use into `src/shared` (SEO, marketing, ui pieces, photo-spot parts, `LanguageSwitcher`, `useIsMobile`, `useMediaQuery`, `useRecentlyViewed`, `useAnchoredMenuPosition`, `languageRouting`, `perfMode`, `security`, `lib/utils` → `shared/utils/cn`); app-only code into `src/app` (`SplashScreen`, the hello effect, `ViewTransition`, `chunkRecovery`). Deleted, unused: `PaymentComingSoon`, `PropertyGuide`, `SocialVideoEmbed`. The moved files now meet the full lint rules (dead variables, props and handlers removed; `any` typed). `check:boundaries` reports any file put back in a retired folder; lint rejects `@/src/{components,hooks,context,utils,lib}`, `@/hooks`, `@/lib`; those aliases are removed. The fix commit restores the tablet-scroll CSS import the move script had rewritten (it broke the build and two home tests) and updates the docs that named the old folders. Test edits: `import-review.render` mocks the four listing parts by file (same stubs); others path only.
- Admin splits, each after a characterization test written on the old code and committed first (markup snapshots for components, `renderHook` with the API mocked for hooks); every snapshot and assertion passes unchanged after the split. Old → new lines of the file that stayed:

  | File | Lines | Commits (test, split) | Where the parts went |
  |---|---|---|---|
  | `EditPlanModal` | 470 → 110 | `aad9d68fe`, `02e36fadc` | plan-form sections |
  | `VillaDestinationForm` | 431 → 183 | `b42277864`, `0333c5ae2` | editor sections |
  | `UserManagerDetail` | 421 → 70 | `089b357ef`, `f45df58b5` | `UserViewModal`, `UserEditModal` + fields |
  | `AdBannerManagerForm` | 421 → 97 | `133d9ac8a`, `eb5097ad8` | banner-form sections |
  | `PropertyManagerDetail` | 413 → 181 | `952aae224`, `a83913a42` | view and edit sections |
  | `AnalyticsDashboard` | 411 → 86 | `b8cf540fc`, `17121af95` | one component per panel |
  | `PropertyManager` | 398 → 133 | `38ec380e3`, `d1e0b0250` | `property-list/` |
  | `VillaDestinationsManager` | 395 → 101 | `a28b6e18c`, `2c20fbdf2` | `useVillaDestinationsAdmin`, header, row; rules in `domain/villaDestinationDraft` |
  | `AdminSidebar` | 374 → 90 | `6aadebe0e`, `8fa03c3eb` | `sidebar/` (nav groups, header, group, collapse toggle) |
  | `InquiryManager` | 359 → 119 | `d3262455c`, `c262779aa` | `inquiries/` |
  | `DiscountCodeManagerForm` | 359 → deleted | `a6bffe269`, `abb7e8b47` | `discount-code-form/` (`CreateCodeModal`, `BulkGenerateModal`, fields) |
  | `EmailManager` | 357 → 165 | `cdd56a552`, `ee8391409` | `email/` |
  | `useEmailManager` | 326 → 68 | `b3df05a87`, `ceb0502c2` | `useEmailNotify`, `useEmailTemplateActions`, `useEmailWindows`; `domain/emailTemplates` |
  | `UserManager` | 356 → 126 | `2bb5ece0f`, `bd6760549` | `user-list/` |
  | `useHowItWorksManager` | 391 → 137 | `41a53bc16`, `85496cc24` | `useHowItWorksFormLists`; `domain/howItWorksContent` |
  | `usePropertyManager` | 338 → 189 | `e0f9e3214`, `973c3a806` | `useFlashMessages`; `domain/adminPropertyList` |
  | `PromotionCouponManagerForm` | 332 → 145 | `81b56813d`, `62a584381` | `promotion-coupon-form/` |
  | `usePricingManager` | 318 → 141 | `849b89597`, `72584701d` | `useProductFeatureEditor`; `domain/pricingProduct` (the `Product` type moved here, data re-exports it) |
  | `useAgencyManager` | 306 → 140 | `152ab92bd`, `a474da829` | `useAgencySubscriptionActions`; `domain/agencyAdminForm` |
  | `CityShowcaseForm` | 304 → 143 | `1ca1db345`, `4b57fa162` | `city-showcase-form/`, `useCityPhotoUpload`; `domain/cityShowcaseDraft` |

  New pure rules have unit tests (`villaDestinationDraftRows`, `emailTemplates`, `adminPropertyList`, `pricingProduct`, `agencyAdminForm`). The largest admin source file is now `SubscriptionPanel` (296 lines).
- Intended change (stated in `973c3a806`, `72584701d`, `a474da829`): the timed success/error messages of the property list, pricing and agency screens go through the new `useFlashMessages`, so their timers stop when the screen closes (before, a timer could fire after unmount). Nothing else changes what the user sees or what is sent.
- Test edits, all stated in their commits: path-only imports in the discount-code, how-it-works and property-list characterization tests (the helpers moved); a cast in `usePropertyManager.characterization` and a kept `setEditForm` mock in the user-window test so they type-check (same assertions, pass on old and new code).
- Validation (at `4b57fa162`): type-check, `npm run lint` (`src` and `backend/src`), `check:boundaries` clean (47 public APIs; backend 979 files, no cycles, 494 known exceptions as before); vitest 733 files (1 skipped) / 5,816 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 215,435 B, unchanged since the legacy move; up-front 1,694,975 B, +605 B vs 1,694,370 B at `c1f7402cc`. The admin screens are lazy except the ad-banner ones, which the `promo-slots` build rule puts in a chunk the entry preloads, so the ad-banner form split is the likely source; not measured per commit); 59/59 smoke routes. **Full E2E** (same local set-up as before: in-memory DB seeded with products, dev admin, agencies, mock properties and developments; placeholder secrets; Chromium + mobile, 282 tests): 185 passed, 76 skipped, 21 failed. All 21 are known: 19 also failed in the run after the session split (`9e9439c70`), and the other 2 (mobile `id-obfuscation`, raw ids in API answers) failed in the B4, B6 and B8h-3 runs too and passed only in that last one. 2 that failed last time passed (`list-collapse` cold-server reload, `balkan-explorer` shared link). No new failure. Not checked signed-in as an admin in a browser.
- Still open in Phase 3 (needs a decision or is a larger job): the `promo-slots` chunk (713 kB, the ad slots plus the admin ad-banner screens and the shared code Rollup moves into a manual chunk) is preloaded by every page, as before; making it lazy needs care, because a past chunk change caused a blank page (see `vite.config.ts`); `src/shared/components/classic/` duplicates `ui/` dialogs with a different look (merging changes how about 22 screens' dialogs look); the B8h items (the discount-code optimistic delete leaves the row until the refetch; `useSuperAdminClaim` invalidates a key no live query uses) and the admin effect loads (done since, see the top of this section); readers can move from `useAppContext` to `useSession`; 76 source files outside the admin screens are still over 300 lines (largest: `home/domain/villaDestinations.ts` 2,334, data; `map/useGoogleMap` 2,203; `map/use3DMap` 1,596; `PropertyGallery` 1,303; `MapPropertyMarker` 1,267; `shared/utils/validation` 1,189; `team-lanyard-rail` 1,179; `shared/icons/icons.ts` 1,044, data; `PropertyInfo` 1,004).

**Shared-code cleanup and the biggest admin splits (2026-12-24).** Merged the branch's new backend work first (`b51e8f439`; one conflict in `scripts/check-boundaries.mjs`, resolved by keeping both sides' changes), validated and pushed. Then, local commits, not pushed:
- `e242c3400`: shared code no longer imports a feature. The listing-event rules (`listingEvents`, `listingEvent`) moved from `listing-events` to `src/shared/search/events/`, next to the event search params that moved before, because the shared listing filter (`src/shared/property/propertyUtils`) uses them; `listing-events` re-exports them, so its code and tests are unchanged. Deleted the unused `src/shared/components/decorative/Decorative3D.tsx` (957 lines) and `Decorative3DShapes.tsx`. Test edit: `explore-cities-page.test` drops its mock of `Decorative3D`, which the page never imported.
- Admin splits, each after characterization tests written on the old code (snapshots of the markup plus the requests and handlers): `AgencyManagerDetail` 633 → 65 (`f5a699d4d` tests, `0d6f51138`: view and edit windows and their sections in `agency-detail/`); `HowItWorksManagerForm` 562 → 111 (`7e6366e10`, `790cf3333`: picker, fields and the three editors in `how-it-works-form/`); `SystemSettings` 553 → 105 (`cd58946dd` tests, `27e7da81f`: `useSystemSettings`, five tab components, tab list, password window); `AgentRequestManager` 486 → 61 (`5372ae6a5`, `a4d2ebeff`: `useAgentRequests`, stats, filters, table, detail window; pure `domain/agentRequestDisplay` with unit tests). Every new file is under ~150 lines; the snapshots pass unchanged; no intended behaviour change.
- Validation (at `a4d2ebeff`): type-check, `eslint src`, boundaries clean; vitest 707 files / 5,667 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry and up-front unchanged at 215,554 B / 1,694,489 B); 59/59 smoke routes. No E2E run. Not checked signed-in as an admin in a browser.
- Open items: the System settings and agent-request loads are still effects, not TanStack queries (kept as they were); the admin files still over ~300 lines (all split since, see the top of this section): `EditPlanModal` 470, `VillaDestinationForm` 431, `UserManagerDetail` 421, `AdBannerManagerForm` 421, `PropertyManagerDetail` 413, `AnalyticsDashboard` 411, `PropertyManager` 398, `VillaDestinationsManager` 395, `useHowItWorksManager` 391, `AdminSidebar` 374, `InquiryManager`/`DiscountCodeManagerForm` 359, `EmailManager` 357, `UserManager` 356, `usePropertyManager` 338, `PromotionCouponManagerForm` 332, `useEmailManager` 326, `usePricingManager` 318, `useAgencyManager` 306, `CityShowcaseForm` 304; `src/shared/components/classic/` (the older `Modal`, `AlertDialog`, `Toast`, used by about 22 files) still duplicates `ui/` with a different look: merging them changes how those dialogs look, so it waits for a decision.

**The last two flat features layered (2026-12-24). All 47 features are layered and registered.** `balkan-explorer` (`f7cabd922`): registered in `MIGRATED`/`MODULES`; its domain no longer imports market-pages types (it declares the fields it reads) or the app's paths (`explorerSearchPath` moved to presentation over a pure `explorerSearchQuery`); tests moved out of `tests/domain/`. `how-it-works`: characterization tests first (`34cce3589`: per-tab markup snapshots, the videos request, fallbacks, tab links), then `HowItWorksPage` (1,897 lines) split into 26 files under ~150 lines (shell, getting-started, premium, roles), `domain/` (`featureText`, `videos`), `data/` (`howItWorksApi`, `howItWorksKeys`), `useHowItWorksVideos` (query) and `useActiveTab`; the snapshots pass unchanged. Intended change: the videos request goes through the shared HTTP client (was a raw `fetch`). Removed dead code (`findVideoByKey`, `pricesLoading`, `getTabColor`). Validation: type-check, `eslint src`, boundaries clean; vitest 703 files / 5,635 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry and up-front unchanged at 215,554 B / 1,694,489 B); 59/59 smoke routes. No E2E run.

**AppContext split, step 5b — the session (2026-12-24). The split is complete.** Local commit `ca34e66f9`. The session (`currentUser`, auth check, user-data load, expiry, pending redirect / email verification) moved into the auth feature: `domain/sessionState.ts` (`sessionReducer`) + `presentation/session/sessionStore.ts` (`dispatchSession`, `useSession`, `useSessionValue`, `sessionNow`, `resetSession`). The app reducer and initial state are gone; the flows are plain functions in `src/app/providers/app-state/sessionFlows.ts` and `listingWrites.ts`; `AppProvider` keeps only side effects; `useAppContext` is a facade over the store so its 110 readers are unchanged. Removed the never-set `AppState.user` and unused `allMunicipalities`. Validation: type-check, `eslint src`, boundaries clean; vitest 701 files / 5,618 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs); entry 215,554 B (−1,943 B), up-front 1,694,489 B (−1,936 B); 59/59 smoke routes. **Full E2E after the split** (at `9e9439c70`, same local backend set-up as after B8, Chromium + mobile, 282 tests): 176 passed, 85 skipped, 21 failed. 19 of the 21 are the known set from the B8 run (pre-existing, also failing on `main`); 3 of that set passed this time (the pinch-zoom flake, the 2 mobile `id-obfuscation` checks). The 2 others: `list-collapse` (/en/search) passed on a rerun against a warm dev server (a cold-server reload flake); `balkan-explorer` "shared link opens on it" fails 2 of 3 repeats here **and equally at `d346645fb` (before the session step) and at `61326cc2c` (B8, where it had passed)**, so it is timing in this environment (two home-page loads in a 30 s test), not the split. No new failure from the split. Open items: readers can move from `useAppContext` to `useSession` gradually (then the facade goes); `aiSearch` "closed deck" test failed once under full-suite load and passes alone (like `MobileTopBarActions`).

**AppContext split, step 5a — app-wide windows (2026-12-24).** Local commit `d2fcf96d2`, not pushed. The windows (sign-in, pricing, subscription, enterprise, listing limit, discount game, alert) and what they carry (pending listing, subscription, agency answers, game discount) moved to `src/app/store/dialogsStore` (zustand, `dialogActions` + `useDialogs`). 87 dispatch calls in 50 files converted; no intended behaviour change. 21 test files use the `recordDialogActions` harness so their assertions stay unchanged (listed in the commit). Validation: type-check, `eslint src`, boundaries clean; vitest 701 files / 5,618 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs); entry 217,497 B (−551 B), up-front 1,696,425 B (−558 B); 59/59 smoke routes. No E2E run. Left in the app state: the session only (step 5b). Open items: nothing opens the pricing/subscription windows; `uiStore` keeps unused window flags; the test harness maps the new actions to the old action shapes and can go once the tests assert the store directly.

**AppContext split, step 4 — loaded listings (2026-12-24).** Local commit `de9454230`, not pushed. The app's loaded listings moved into `properties` (`domain/loadedListings` + a zustand store; `loadListings` replaces the context's `fetchProperties`, same request). `createListing`/`updateListing` stay on the context until the session slice, because they update the user's plan; they write to the store. No intended behaviour change; test edits are listed in the commit. Validation: type-check, `eslint src`, boundaries (49 modules) clean; vitest 700 files / 5,617 tests (1 skipped), 0 failing (one earlier full run had a timing failure in `MobileTopBarActions.test.tsx` that passed alone, with and without this change); build OK (285 prerendered, 152 sitemap URLs); entry 218,048 B (−421 B), up-front 1,696,983 B (−421 B); 59/59 smoke routes. No E2E run. Left in the app state: the session and the dialogs.

**AppContext split, step 3 — conversations (2026-12-24).** Local commit `16a969882`, not pushed. The conversation list and the inbox request moved into `messaging` (`domain/conversationList` + a zustand store; flows `openConversation`, `removeConversation`, `postMessage` replace the context's `createConversation`/`deleteConversation`/`sendMessage`). The session loads and clears the list at the same moments as before. Intended changes and test edits are listed in the commit. Validation: type-check, `eslint src`, boundaries clean; vitest 699 files / 5,616 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs); entry 218,469 B (−740 B), up-front 1,697,404 B (+4,699 B: zustand, 5,439 B, now loads up front because the app provider reads the store; the dialogs and session slices will need it up front anyway); 59/59 smoke routes. No E2E run. Left in the app state: listings, the session and the dialogs.

**AppContext split, step 2 — search page view state (2026-12-24).** Local commit, not pushed. `searchPageState` moved into the `search` feature (zustand store + `domain/searchPageDefaults`; `updateSearchPageState` is now a plain function from the search index). 12 writers repointed; `AppContext` no longer offers it. Test edits as listed in the commit (moved/mocked, same assertions). Validation: type-check, `eslint src`, boundaries clean; vitest 698 files / 5,615 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 219,209 B (−360 B), up-front 1,692,705 B (−360 B)); 59/59 smoke routes. No E2E run. Left in the app state: conversations, listings, the session and the dialogs.

**AppContext split, step 1 (2026-12-24).** Local commits, not pushed: `d952a8dce` (reducer characterization, 23 tests), `28854f1cf` (split), `22ccba0de` (comparison out).
- `src/app/providers/AppContext.tsx` 790 → 66 lines. `app-state/` holds one reducer per part (session, dialogs, listings, conversations, search page) combined by `appReducer`, `initialAppState`, and the actions in `useSessionActions`, `useListingActions`, `useConversationActions`, `useAppRealtime` (+ pure `realtimeEvents`, tested). Same context value, action names, requests and order of effects; each action group is memoized.
- The compared-homes list left the app state: `comparison` feature, `domain/comparedList` + a zustand store (`useComparedIds`, `useIsCompared`, `useCompareActions`, `compareActions`, `comparedIdsNow`), in memory for the visit as before. `PropertyCard` no longer re-renders on every app-state change (it subscribes to its own compared flag).
- Test edits (intended move, same behaviour): the reducer test's comparison block moved to `comparison/tests/comparedList.test.tsx`; the property card's compare test reads the store instead of the dispatched actions.
- Validation: type-check, `eslint src`, boundaries clean; vitest 697 files / 5,613 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 219,569 B (−467 B), up-front 1,693,065 B (−467 B)); 59/59 smoke routes. No E2E run for this step.
- Next slices, in order: search page state → `search` (3 readers, 5 writers); conversations → `messaging` (8 readers; it already has a query cache); listings (`properties`, 7 readers) → the properties query cache; then the session (`currentUser` ~80 files, `isAuthenticated` ~40) → `auth` `useSession` + dialogs → `uiStore`.

**B9 — legacy roots emptied (2026-12-24).** Local commits, not pushed: `6cb679380` (B9a components/), `93979036a` (B9b the other roots), (docs).
- The root folders `components/`, `context/`, `services/`, `utils/`, `config/`, `constants/` and the files `constants.ts`, `types.ts` are gone. Every file moved with `git mv` (history kept) and its importers were rewritten; see the two commit messages for the full map. In short: app shell and app-wide dialogs and providers → `src/app/` (`layout/`, `components/`, `providers/AppContext.tsx`, `providers/AlertContext.tsx`); shared UI → `src/shared/components/` (`layout/`, `avatar/`, `classic/`, `decorative/`, `ui/`); icons → `src/shared/icons/`; types → `src/shared/types/models.ts`; listing rules → `src/shared/property/`; formatting/slug helpers → `src/shared/utils/`; map tables → `src/shared/map/`; image URLs → `src/infrastructure/media/`; the AI and geocoding clients → `src/infrastructure/{ai,geo}/`; feature-owned files into their features (`achievements`, `agents`, `home`, new Tier A `how-it-works`).
- Removed: the three re-export shims (`utils/balkanLocations`, `utils/amenityMatch`, `constants/countries`), the duplicate `StarRating`, the unused `src/shared/components` barrel and `layout/` barrel (with an older `FooterCityscape` copy and the unused `FloatingContactButtons`), the `@/utils`, `@/components`, `@/constants`, `@/config` aliases.
- Rules: `TRANSITIONAL_LEGACY` and `LEGACY_EXCEPTIONS` are empty; the legacy patterns stay, so the folders cannot come back. `bedroomFilter` and `featureMatchRequest` joined `PURE_SHARED`; `data/` may use `src/infrastructure/geo`.
- Intended change: `osmService` calls the geocoding endpoints through `apiRequest` instead of raw `fetch` (lint rule now applies to it): same paths, now with cookies and a JSON content type like every other API read; failures still give `[]`/`null`.
- Test edits, path only: `i18n-keys` no longer scans the removed `components/` root; `imageStreamHeroOffscreen` reads the moved file; `villa-search-map`'s `typeof import(...)`.
- Validation: type-check, lint (whole `src/`), boundaries clean (48 public APIs, 45 layered features); vitest 693 files / 5,583 tests (1 skipped), 0 failing; Cloudflare functions bundle (`wrangler pages functions build`); build OK (285 prerendered, 152 sitemap URLs; entry 220,036 B (+1,594 B: the country table left the icon chunk with its shim, `app-constants` −1,589 B), up-front 1,693,532 B (+14 B)); 59/59 smoke routes. The full E2E was run before B9 (below); B9 changes import paths only, apart from `osmService`.
- **Open (not done in Phase 3):**
  1. **`AppContext` state split** (steps 1–5b done above: everything moved out; AppContext is now a facade over the auth session store). Done; was: the session → `auth` `useSession`, and the dialogs → `uiStore`.
  2. Done: `balkan-explorer` and `how-it-works` are layered (see the top of this section).
  3. Done: `propertyUtils` no longer imports a feature, and `Decorative3D` is deleted (see the top of this section). Still open: `src/shared/components/classic/` duplicates `ui/` dialogs with a different look (a visual change, waits for a decision).
  4. In progress: the four biggest admin files are split (see the top of this section); the rest of the B8h-3 list and the B8h open items remain.

**B8h-3 — admin, split by area (2026-12-24).** Local commits, not pushed: `3365402c2`, `d77c71faa`, `290d794e6`, `cd0e5b223` (tests), `a33d7bc69`, `11aa3443e` (tests), `2598d14a6`, (docs).
- `data/adminApi.ts` (693 lines) split into one file per area (`userAdminApi`, `listingApprovalApi`, `discountCodeApi`, `agencySubscriptionAdminApi`, `productAdminApi`, `promotionPlanAdminApi`, `licenseAdminApi`, `villaDestinationAdminApi`, `cityShowcaseAdminApi`, `cityPhotoAdminApi`, `cityDirectoryApi`); `useAdminData.ts` (711) split into `presentation/hooks/admin-data/` (one hook file per area, `cacheInvalidation`, `adminDataKeys`, which maps to the shared key factories and so lives in presentation). Unused `useAdminQueries.ts` deleted.
- Every inline request moved into `data/` (`siteContentApi`, `propertyAdminApi`, `adBannerAdminApi`, `inquiryAdminApi`, `agencyAdminApi`, `activityLogApi`, `businessListingAdminApi`, `agentRequestAdminApi`, `systemSettingsApi`, `emailConfigApi`, `siteSettingsApi`, `promotionCouponApi`) with the types in `domain/`. No admin presentation file calls `apiRequest`, `uploadRequest` or `fetch` now. Same paths and bodies.
- Splits: `SiteSettingsManager` 750 → 58 (`useSiteSettingsForm`, a form context, field components, one component per tab, header, tab bar, email preview, brand colours, footer links; `domain/siteSettingsFields`); `PricingManagerForm` 710 → 75 (six sections in `pricing-form/`, markup byte-identical); the subscription panels out of `UserManagerDetail`; `PlanCard`/`EditPlanModal`; the activity analytics, heatmap and list; the three email modals; `LogoUpload`; `AgencyListingLimitOverride`; `DEFAULT_SETTINGS`; `domain/villaDestinationDraft`.
- New tests: `siteSettings.characterization` (14, written on the old screen), `pricingForm.characterization` (6: 3 markup snapshots + wiring, written on the old form), 5 more in `adminDomain` (villa draft ×3, settings fields ×2).
- Intended change: the email-branding tab's two light/dark switches now belong to that tab, so they start at "light" again when the tab is reopened (before, they kept the last choice while the screen stayed open).
- Test edits: `VillaDestinationForm.test` imports `emptyDraft`/`DestinationDraft` from the domain file (path only); `city-photos`, `city-photos-snapshot`, `city-showcase-admin-form` type imports follow the API split (path only; left out of `3365402c2` by mistake, committed in `2598d14a6`); one `pricingForm` assertion made exact so it type-checks (stricter, passes on old and new code).
- Validation: type-check, `eslint src/features/admin`, boundaries clean; vitest 693 files / 5,583 tests (1 skipped), 0 failing; admin set 21 files / 192 tests; build OK (entry 218,442 B and up-front 1,693,518 B, −240 B vs B8h; `AdminDashboard` 607.8 kB, `promo-slots` 712.6 kB; 285 prerendered, 152 sitemap URLs); 59/59 smoke routes. Not checked signed-in as an admin in a browser.
- Open items: admin files still over ~300 lines (the next split candidates): `AgencyManagerDetail` 633, `HowItWorksManagerForm` 562, `SystemSettings` 553, `AgentRequestManager` 486, `EditPlanModal` 470, `VillaDestinationForm` 431, `UserManagerDetail` 421, `AdBannerManagerForm` 421, `PropertyManagerDetail` 413, `AnalyticsDashboard` 411, `PropertyManager` 398, `VillaDestinationsManager` 395, `useHowItWorksManager` 391, `AdminSidebar` 374, `InquiryManager`/`DiscountCodeManagerForm` 359, `EmailManager` 357, `UserManager` 356, `usePropertyManager` 338, `PromotionCouponManagerForm` 332, `useEmailManager` 326, `usePricingManager` 318, `useAgencyManager` 306, `CityShowcaseForm` 304. The B8h open items (discount-code optimistic delete, `useSuperAdminClaim` key) still stand.

**Full E2E after the map state hook and highlighted-listings splits (2026-12-25, at `82e255981`).** Same set-up: 184 passed, 76 skipped, 22 failed, **0 new**: every failure is one of the earlier runs'. Against the run at `540c0596f`: both `balkan-explorer` tests passed (pinch-zoom and shared link), and the `residence-explorer` phone sheet failed on mobile as well as Chromium (it has failed on either or both before, and on `origin/main`).

**Full E2E after the slider and map-layer splits (2026-12-25, at `540c0596f`).** Same set-up: 183 passed, 76 skipped, 23 failed, **0 new**. Against the run at `38a0556bd`: the phone sheet failed on Chromium instead of mobile, and three more failed on Chromium. `balkan-explorer` shared link passed when run alone (flaky). `residence-explorer` inquiry and phone sheet failed again alone; both also fail on `origin/main` (see the run after B8), and the residence explorer imports none of the split files. The other 20 are the run before's set.

**Full E2E on the pushed branch (2026-12-25, at `38a0556bd`).** Same set-up (local backend, in-memory DB seeded with products, dev admin, 8 agencies, mock properties and developments; placeholder secrets as env vars; Chromium + mobile, 282 tests): 185 passed, 76 skipped, 21 failed, **0 new**. Against the previous full run (21 failed): `balkan-explorer` pinch-zoom (Chromium) failed this time, and fails alone again ("target page closed"; it also fails on both sides of the merge when run alone, see below); the `residence-explorer` phone sheet failed on mobile instead of Chromium, and run alone 3 times per browser it failed 3 of 6 (it also fails on `origin/main`, see below); the `residence-explorer` inquiry passed. The rest are the known set: `auth-flow` ×4, `agent-profile` edit button ×2, `id-obfuscation` ×4, `navigation` new listing ×2, `residence-explorer` drawer, `responsive-layout` sideways login ×4 and filter sheet ×2. The splits after `38a0556bd` (the last five table rows) were run next, see the following note.

**Full E2E after B8 (2026-12-24, at `61326cc2c`).** Local backend on an in-memory DB seeded with products, dev admin, 8 agencies, mock properties and developments; placeholder secrets as env vars; Chromium + mobile, 282 tests: 184 passed, 76 skipped, 22 failed.
- 12 of the 22 are B6's known set. The other 10: `balkan-explorer` pinch-zoom passed on a rerun (flaky); the remaining 9 (`auth-flow` close button, `residence-explorer` inquiry and phone sheet, `responsive-layout` sideways login ×4 and filter sheet after rotating ×2) also fail on `origin/main` (`d51cb35bc`, run in a separate worktree against the same backend: 13 failures in those three specs, a superset of the branch's 12 on the rerun). Cause seen in the logs: main's sideways-phone `RotateDeviceOverlay` (added 2026-12-20) covers the page the 2026-12-18 responsive tests drive, and the auth modal backdrop / explorer hero column intercept clicks. **No new failure from the migration.** Main's failing specs are pre-existing and left as they are.

**B8h — admin, layer move (2026-12-23).**
- `63a710e1c`: 44 characterization tests on the old code (`admin/tests/`): `adminShell` (32: the access cards for signed-out, no token, buyer, loading and super admin; every `/admin/:section` URL to its screen; pending licences above the user list; the section change navigates) and `adminStats` (12: the header's `/admin/stats` with the bearer token, the 30 s refresh, nothing for a super admin, placeholders while the session restores, no figures on failure; the dashboard's stats and pending-licence requests, its error texts; the heatmap's ranges and error). They pass after the refactor. Edit, harness only: `adminStats` renders inside a `QueryClientProvider` (the three loads are now queries).
- admin refactor (B8h-2):
  - Layout: `api/*` → `data/`, `hooks/*` and the `components/**/use*.ts` hooks → `presentation/hooks/` (subfolders kept), the rest of `components/**` → `presentation/components/`, `AdminDashboard` → `presentation/pages/` (`AdminDashboard.page.ts` points there), colocated tests → `tests/`.
  - `domain/`: the moved pure helpers (`cityShowcaseOptions`, `archiveDisplay`, `residenceAdminValidation`, `residenceCodeForm`, `roleChoices`, `alertEmails`) and the types the data files used to own (`archivedListing`, `residenceCode`, `residenceAdmin`, `cityDirectory`, re-exported from data), plus `adminStats`, `adminUser`, `discountCode`, `villaApproval`, `adminView` (the section union; breaks the layout ↔ sidebar cycle) and `errorMessage` (`messageOf` for caught errors, replacing `catch (err: any)`).
  - `data/`: `adminKeys` (the feature's factory and the admin entries of the shared `queryKeys`, same shapes; the shared alias is deleted; new `pendingLicenses()`, `heatmap(range)`), `adminStatsApi` (`/admin/stats`, the pending-licence list, `/analytics/heatmap`). `adminApi` returns typed results instead of `any`.
  - `AdminLayout`, `AnalyticsDashboard` and `InteractionHeatmap` use `useAdminStats`, `usePendingLicenseAgents` and `useHeatmap` instead of raw `fetch` in effects.
  - Deleted (no users, reference-checked): the 3 barrels; 20 hooks in `useAdminQueries`, `useInvalidateAllData`, 5 email-config and 3 promotion-coupon hooks with their request functions, and 6 `adminApi` functions (`getAllFeaturedSubscriptions`, `checkExpiredSubscriptions`, `getAdminAnalytics`, `getAgencySubscription`, `deactivateUserSubscription`, `getPublicPromotionPlans`).
  - Lint: the feature is in `MIGRATED`, so 177 problems were fixed without changing rules: `any` typed (responses, select values, cache updates, settings fields), unused imports and variables removed (destructured-away fields renamed `_x`), the two empty `catch {}` commented, effect dependencies made honest (the list loads moved below their functions and called through `useLatestRef`, so they run on the same changes as before; `codes`/`emails` memoized; `t` added where used).
  - Registered in `MODULES` (legacy: `context/AppContext`, `constants`, `constants/countries`, `config/mediaConfig`, `config/seededCityImages` (new transitional reason), `components/shared/UserAvatar`, `types`). `vite.config.ts`'s `promo-slots` rule follows the new paths of the ad-banner screens (same chunk, same size).
  - 5 new unit tests (`adminDomain.test.ts`: `messageOf`, the key shapes). (The B8h commit message said 9; the count was 5.)
- Intended changes:
  - The header figures, the dashboard and the heatmap go through the shared HTTP client, so a 401 refreshes the session.
  - The header and the dashboard share one stats query: one `/admin/stats` request every 30 s instead of two while both are shown. Heatmap ranges are cached per range.
  - The admin access check also re-runs when the language changes (same result, the error text in the new language); the business-listing delete uses the current translator.
- Test edits: `adminStats` harness (above). Outside tests that deep-imported admin files (`src/tests/city-photos*`, `VillaDestinationForm.test`, `city-showcase-admin-form`, `admin-property-location-editor`, `city-picker-options`) follow the move (path only).
- Open items (pinned, not fixed): the optimistic discount-code delete filters a `codes` field the cached list doesn't have, so the row stays until the refetch; `useSuperAdminClaim` invalidates `userKeys.adminList()`, which no live query uses; 18 presentation files still call `apiRequest` inline instead of through `data/`; files above ~150 lines remain (`UserManagerDetail` 903, `SiteSettingsManager` 900, `useAdminData` 711, `PricingManagerForm` 710, `AgencyManagerDetail` 703, `adminApi` 693, `PromotionPlansManagerForm` 688, `SystemSettings` 634, and more): their split is B8h-3. (Inline requests and the first splits: done in B8h-3, above.)
- Validation: type-check, lint, boundaries (47 public APIs, admin layered) clean; vitest 691 files / 5,554 tests (1 skipped), with one failure in the known timing-dependent `villas/tests/useVillaSearch.test.tsx` ("keeps the market in the link"), which passed on its own (12/12) right after; admin 14 files / 99 tests; build OK (285 prerendered, 152 sitemap URLs; entry 218,442 B (−901 B), up-front 1,693,758 B (−840 B) vs B8g; `AdminDashboard` 608.3 kB, `promo-slots` 712.8 kB, both as before); 59/59 smoke routes. Not checked signed-in as an admin in a browser.
- Next: B8h-3 (split the large admin files, move the inline requests into `data/`), the full E2E, B9.

**B8g — auth + `services/apiService` retired (2026-12-23).**
- `be1326ceb`: 60 characterization tests on the old code (`auth/tests/`): `appAuth` (25: the real `AppProvider` sign-in, sign-up, session restore, sign-out, reset, OAuth callback, profile, conversations, listings, the property list query), `authModal` (18: validation, tabs, sign-up phone detection, reset steps, providers, closing) and `authPages` (17: verify email, reset password, the banners, session expired). They pass after the refactor. Edit, harness only: the sign-in window test renders inside a `QueryClientProvider` (the OAuth providers are now a query).
- auth refactor:
  - `domain/`: `passwordRules`, `authValidation` (translator in, English otherwise), `oauthProviders`, `embeddedWebView` (user agent passed in). 11 unit tests (`authDomain.test.ts`).
  - `data/`: `authApi` (moved from `api/`; gains `verifyEmail`, `resendVerificationEmail`; phone stubs and `setPublicKey` removed), `authKeys` (+ `oauthProviders()`).
  - `presentation/`: `AuthModal` (1,015 → 130 lines) = `useAuthFields`, `useAuthActions`, `useSocialSignIn`, `useOAuthProviders`, `usePhoneCountryCode` + `auth-modal/*` (frame, tabs, credentials form, fields, password input and requirements, social sign-in, forgot-password views); `ResetPasswordPage` (298 → 80) = `useResetPassword` + `reset-password/*`; `VerifyEmailPage` (244 → 70) = `useVerifyEmail` + `verify-email/*`; `EmailVerificationRequired` = `useResendVerification`; the shared `AuthCard`.
  - Deleted: the barrels and the unused hooks `useCurrentUser`, `useLogin`, `useLogout`, `usePasswordReset`, `usePhoneAuth`, `useSignup`; the README rewritten.
  - Registered in `MIGRATED`/`MODULES` (legacy: `context/AppContext`, `constants`, `constants/phoneCountryCodes`, `types`).
- `services/apiService.ts` (1,868 lines) deleted. Its last users moved to the owning features, with the same paths and bodies:
  - properties `data/listingWriteApi` (create, update, delete, mark sold/rented/available, reassign, renew, rental history, photo upload): used by `AppContext`, seller, rental, property-details.
  - messaging: `getConversations`, `createConversation` (`domain/conversationMapper`, the listing mapped in presentation), `deleteConversation`; send-to-chat uses `sendChatMessage`/`uploadChatImage`.
  - saved: `loadSavedLists` (favourites + saved searches) for the sign-in load.
  - agents: `addAgentReview`. `PropertyContact` uses the agencies `useAgency` query.
  - `AppContext` now calls the auth, properties, messaging and saved indexes. Its state is unchanged; moving it out is left for B9.
  - The shared `User` type gains `isEmailVerified` and the `stripe` subscription source (both already in the legacy type).
- Intended changes:
  - These calls now go through the shared HTTP client, so a 401 refreshes the session (the old client's refresh never ran: its refresh token was always null). The photo and chat-image uploads show the server's message on failure instead of the old fixed English text.
  - `logout` sends `{}` instead of `{ refreshToken: null }` (the server reads the cookie).
  - The OAuth providers are a cached query instead of a request per opening.
  - The property mapper keeps `originalPrice`, `priceReducedAt`, `generatedVideoUrl` and `hasGeneratedVideo`, which the detail page can now show (the `apiService` copy had them, the properties one didn't).
  - Accessibility: Esc closes the sign-in window, which is a labelled `role="dialog"`; field and form errors are `role="alert"`; the password show/hide buttons on the reset page are named.
  - Timers: the reset page's and the verify page's redirect timers, and the resend cooldown, are cleared on unmount.
  - `PropertyContact`'s agency is a query (`useAgency`, cached) instead of an effect fetch.
- Test edits: the mocks of `@/services/apiService` in 8 test files now mock the owning feature's index (harness only; same mock functions). `useSendToChat.test` now expects `sendChatMessage(id, { text, imageUrl })` (the request body is unchanged; the old function took a whole draft message and dropped the rest). The empty or unused `apiService` mocks in 5 tests (4 empty, `contact-components`' unused `sendContactInquiry`) were removed. `oauth-providers.test` imports from the auth index (path only).
- Open items (pinned, not fixed): without a translator the password messages show `{{match}}` literally (the sign-up submit uses English); the reset page navigates to search and then home.
- Validation: type-check, lint, boundaries (47 public APIs, auth layered) clean; vitest 689 files / 5,510 tests (1 skipped): the first full run found one test file with a duplicate module mock (fixed, see test edits; 24/24 after); the second full run had 0 failures in B8g's files and one failure in `villas/tests/useVillaSearch.test.tsx` ("keeps the market in the link": `'rent'` instead of `'sale'`), which passed in the first full run and in 3 runs on its own and touches no B8g code: recorded as timing-dependent under load; build OK (285 prerendered, 152 sitemap URLs; entry 219,343 B (−6,333 B), up-front 1,694,598 B (−6,365 B) vs B8f); 59/59 smoke routes. Not checked by hand in a browser beyond the smoke run.
- Next: B8h admin, the full E2E, B9 (including moving the session and listing state out of `AppContext`).

**B8f — home (2026-12-23).**
- `98be0dfc9`: 14 characterization tests on the old sections (`home/tests/homeSections.characterization.test.tsx`): the agent and agency leaderboards (request, ranking, cache, podium order, click), popular cities (request, one city per country, Wikipedia lookup order, clicks), testimonials (request, mapping, fallbacks) and the news (request, mapping, fallbacks, country filter). They pass after the refactor. Edit, harness only: the testimonials now go through `apiRequest`, so the cases mock it for `/testimonials?limit=10` instead of stubbing `fetch` (same answers; a failed response is now a rejected request with `statusCode: 500`; the request assertion now expects `apiRequest('/testimonials?limit=10', { requiresAuth: false })` instead of a one-argument `fetch` to the full URL; the mapping and fallback assertions are unchanged).
- home refactor:
  - `domain/`: `featuredPicks`, `leaderboard` (`podium`, `PODIUM_ORDER`), `popularCities` (seed cities, `pickDiverseCities`), `testimonials`, `news`, `shuffle`, `showcaseCity`, `specialOffers`, plus the moved `nameInitials`, `pickShowcaseCities`, `villaDestinations`. 16 new unit tests (`homeDomain.test.ts`).
  - `data/`: `testimonialsApi`, `newsCovers` (Wikipedia covers, same requests), `platformStatsApi`, `homeKeys` (same key shapes), plus the moved `cityShowcaseApi`, `villaDestinationApi`. `villaDestinationKeys`/`cityShowcaseKeys` stay in the shared `queryKeys` (admin uses them too).
  - `presentation/`: `HomePage` (now 119 lines) = `useHomeNavigation`, `useHomePrefetch`, `HomeBelowFold`; the leaderboards (428/494 → 74/77) share `leaderboard/*` (podium layout, pillar, header, stat chip, medals, reveal-on-scroll, agent and agency cards); `HeroSection` (555 → 56) = `hero/*` (title, search box + `useHeroSearch`, suggestion list, actions, stats + `usePlatformStats`, animated number); `NewsSection` (374 → 80) = `news/*`; `AppShowcaseSection` (332 → 136) = `showcase/ShowcaseCmsContent` + content cards; `BalkanVillaDestinationsSection` (281 → 83) = `useVillaDestinations` + `villa-destinations/*`; `PopularCitiesSection` = `usePopularCities` + `popular-cities/PopularCityCard`; `CityShowcaseSection` (201 → 130) = `city-showcase/*`; `HomeSpecialOffersSection` (197 → 71) = `special-offers/SpecialOfferCard`. Queries in `queries/homeQueries.ts` (lazy, below the fold) and `queries/featuredPropertiesQuery.ts`.
  - cities: `cityKeys.featuredPool()` + `featuredCityPoolQuery` (`['featuredCities']`, `getFeaturedCities(50)`), exported with `findWikipediaCityImage`; the seller's market animation uses the same query.
  - Deleted: `FeaturedPropertiesSection` (no users). `src/tests/city-showcase.test.tsx` and `destinationCredits.test.tsx` moved into `home/tests/` (path only).
  - Lint fixes in moved code: `CategoriesSection` typed (no `any`), unused `onPropertyClick` not destructured in `RecentlyViewedSection`, `HomeResidencesSection.test` imports `Development` from the developments index.
  - Registered in `MIGRATED`/`MODULES` (legacy: `context/AppContext`, `components/shared/Footer`, `config/mediaConfig`, `constants/countries`, `utils/slug`, `components/shared/UserAvatar`, `components/ui/image-stream-hero` (new transitional reason), `types`).
- Intended changes:
  - **Prefetch bug fixed.** The page's idle prefetch filled `['topAgentsWeek']` with all agents by rating, `['topAgenciesMonth']` with 3 agencies, `['realEstateNews']` with 12 raw rows and `['testimonials']` without the clamp/fallback, so a section that found the cache warm showed the wrong data. It now runs each section's own query (`getTopAgents(10)`, `getTopAgencies(10)`, `getFeaturedCities(50)`, `fetchLatestNews(50)`, the testimonials request), loaded lazily. 3 tests (`useHomePrefetch.test.tsx`).
  - Testimonials go through `apiRequest` (gains the 401 refresh; same path).
  - The Wikipedia look-up for popular cities keeps going when the picked list changes (it used to drop a running lookup's result); it stops only when the section leaves.
  - Build: the stale `home-below-fold` manual chunk in `vite.config.ts` is removed. As a manual chunk it took shared code in and the entry preloaded it with the avatar art on every page; now each section is its own lazy chunk.
- Validation: type-check, lint, boundaries (47 public APIs, home layered) clean; vitest 685 files / 5,439 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 225,676 B (+1,290 B, shared code that sat in the preloaded `home-below-fold` chunk), up-front 1,700,963 B (−199,493 B) vs B8e; HomePage chunk 74.7 kB vs 71.2 kB); 59/59 smoke routes. Not checked by hand in a browser beyond the smoke run.
- Left: `useDestinationImages` (210 lines, mostly comments) not split.
- Next: B8g auth + `apiService`/`AppContext` retirement, then B8h admin, the full E2E, B9.

**B8e — market-pages + cities (2026-12-23).**
- `971e1d219` market-pages: layered (`domain/`, `data/` + `marketPageKeys` moved from `src/shared/query/queryKeys`, same shapes, `presentation/`); the `functions/` and `scripts/` imports follow the move. Test edits: path only.
- `57960770c`: characterization tests on the old cities code — the dashboard (10), the neighbourhood map (10) and the explore page (9). They pass after the refactor. Edits: path only, and harness only in the explore test and `src/tests/explore-cities-page.test.tsx`: the page now asks through the feature's `apiRequest` instead of `apiService.getFeaturedCities`, so the `apiRequest` mock answers `/cities/featured?limit=N` from the same `getFeaturedCities` mock; assertions unchanged.
- cities refactor:
  - `domain/`: `cityMetrics` (figures, health score, demand/investment/health bands, trend tone, budget, rent, country bars), `searchBounds`, `suburbMapColors`, `suburbMatching`, `suburbProfile` (investment grade, rank, vs-average, demand level), `exploreCities`, plus the moved `priceEstimates`, `priceHistoryChart`, `neighbourhoodFacts`, `sourceSiteName`, `districtTessellation`. 19 new unit tests.
  - `data/`: `cityApi`, `cityInsightsApi`, `savedCitiesApi`, `suburbApi`, `cityKeys` (`cityKeys`, `suburbKeys`, `cityInsightsKeys` moved from the shared `queryKeys`, plus `savedCityKeys`; same shapes), `wikipediaImage` (same fetch sequence).
  - `presentation/`: `CityDashboard` (1,319 → 114 lines) = `useCityDashboard` + `dashboard/*` cards + `neighbourhoods/*`; `CitySuburbMap` = `useSuburbMapData` + layers, overlays, legend; `CityRecommendations` = `useExploreCities`, `useSelectedCountry`, `useOpenCitySearch` (shared by both pages) + `explore/*`; `CityMarketCard` = `useCityCardImage` + `city-card/*`; `SuburbDetailPanel` (302 → 66) = header, price figures, profile details. `ExploreCitiesHeroBanner` moved in from `components/shared` (its only user).
  - Deleted: the three unused barrels; dead hooks `useFeaturedCities`, `usePrefetchFeaturedCities`, `useInvalidateCityQueries`, `useTriggerMarketDataUpdate` and `triggerMarketDataUpdate`; the city functions and `CityMarketData` copy in `services/apiService` (no users left).
  - Registered in `MIGRATED`/`MODULES` (legacy: `components/shared/Footer`, `utils/currency`, `constants`, `config/mediaConfig`, `config/mapStyles`, `context/AppContext`, `services/osmService`).
- Intended changes: the explore list is a TanStack query (`cityKeys.featured(100)`, same request, `retry: false`, cached for 5 min, so going back to the page shows it at once). Everything else (requests, markup, texts) is unchanged.
- Open item (pinned by a test, not fixed): a boundary whose own name has no Latin letters normalises to `''` and matches the first neighbourhood.
- Validation: type-check, lint, boundaries (47 public APIs, cities and market-pages layered) clean; vitest 681 files / 5,405 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs, entry 224,386 B (+2,740 B), up-front 1,900,456 B (+124 B) vs B8d — the entry grew by Rollup moving shared code between eager chunks; no cities code is in it); 59/59 smoke routes. Not checked in a browser beyond the smoke run.
- Next: B8f home (done, see above).

**B8d — promotions + promo (2026-12-23).**
- `5eb312100`: characterization tests on the old code — promotions: the selector (21: loading, pricing, coupon, checkout, free, allowance, hand-back, extension, urgent badge, ended, modal) and My Promotions + history (18); promo: the slot, sticky bar and preview indicator (16). They pass after the refactor. Edits: path only (the move), and harness only: the selector and history tests render inside a `QueryClientProvider` (their data are queries now); assertions unchanged.
- `f5e6fb288` promotions:
  - `domain/`: `promotionTypes`, `promotionMapper` (the `GET /promotions` cards and counts, the tab filter), `promotionPricing`, `purchaseRoute`, `promotionTimeline`. 17 unit tests.
  - `data/promotionApi` (live functions only, same requests; the list and auto-extend calls keep `encryptResponse`), `promotionKeys` (same shapes + `tiers`, `allocation`).
  - `presentation/`: `PromotionSelector` (546 → 109 lines) = header, notices, options, urgent section, tier grid, summary, skip actions over `usePromotionSelector` = `usePromotionOptions` + `useCouponCheck` + `usePromotionPurchase`; the card (310 → 56) = banners, sections, controls, countdown; the history dialog = `usePromotionHistory` + totals/entry parts; `MyPromotions` (520 → 63) = `useMyPromotions` (one dialog union) + toast, overview parts, listing picker, dialogs. `dom/goToPayment`.
  - The index exports `PromotionModal`, `PromotionSelector` and types only. The promotion functions left in `services/apiService` had no users and are deleted.
  - Intended changes: tiers, allocation and history are queries (same requests; history cached on reopen); a stale coupon result is ignored; the owner's listings load only while the listing picker is open; the history, listing-picker and full-screen promotion dialogs close on Esc and have labels; icon-only buttons have names; the never-shown "payments coming soon" banner and the dead hooks/API functions are removed.
- `afe96f9c2` promo:
  - `domain/`: `promoTypes`, `adFormats` (box shape), `placement`, `sideRails`, `inFeed` (break positions), `adsenseVerdict`. 7 unit tests.
  - `data/`: `bannerApi`, `promoKeys` (`adBannerKeys` moved from `src/shared/query/queryKeys`, same shape), `promoStorage` (same sessionStorage keys).
  - `presentation/`: `Slot` (335 → 117) = `AdvertisePlaceholder` + `BookedBanner`; `StickyBar` (341 → 67) = `useStickyBar` + `StickyParts`; shared `BannerParts`; `NetworkFill` + `adsenseConfig`; hooks `useImpression`, `useIsDesktop`, `useImageAspect`; `dom/adsenseDebug`. Behaviour unchanged.
  - Rental and villas import `@/src/features/promo` instead of `@/features/promo`.
  - Test edits, path only: `ad-placeholder`, `gallery-frame-fit`, `gallery-frame-size`, `property-gallery-slides`, `networkAd`, `inFeedAds`, `sideRailAds` (→ `domain/sideRails`), the promo characterization test.
- Registered both in `MIGRATED`/`MODULES` (legacy: promotions `constants`, `config/mediaConfig`, `utils/currency`; promo `config/mediaConfig`).
- Validation: type-check, lint, boundaries (47 public APIs, promotions and promo layered) clean; vitest 677 files / 5,357 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs, entry 221,646 B (−1,261 B), up-front 1,900,332 B (−581 B) vs B8c); 59/59 smoke routes. Not checked signed in in a browser (buying, extending, auto-extend, history).
- Next: B8e cities + market-pages.

**B8c — messaging + conversations (2026-12-23).**
- `a4620fde7`: 27 characterization tests (`messaging/tests/messaging.characterization.test.tsx`) on the old code. They pass after the refactor. Edits: path only (the four imports, the `pwa` mock, `@/src/shared/types`); harness: a test token is set (the photo upload now goes through `uploadRequest`, which needs one) and the direct conversation's fixture has `propertyId: undefined` instead of `null` cast to a string (same lookup).
- Refactor:
  - `conversations` is merged into `messaging` and deleted. Its hooks, keys and API (and messaging's own `useConversationQueries` + `ConversationApiClient`) had no users; only `sendMessage` was used, by agents' contact flow, and it stays with the same request (`encryptResponse`), exported from the messaging index.
  - `domain/`: `messageMapper` (`toMessage`, `senderIdOf`, `isOwnMessage`), `participants` (seller/buyer/author, notification name, list row status, badge), `relativeTime`, `inboxLayout` (phone width, auto-select, page state). 9 unit tests.
  - `data/conversationApi`: the view's requests, moved from `apiService` with the same paths and bodies: `GET /conversations/:id`, `POST …/messages`, `POST …/upload-image`, `GET /conversations/security-warning`, `PATCH …/read`.
  - `presentation/`: `ConversationView` (487 → 63 lines) = `ConversationHeader`, `SecurityBanners`, `MessageList`, `MessageBubble`, `MessageImage`, `TypingIndicator`, `QuickReplies` + `useConversationMessages` (load, socket room, typing), `useSendChatMessage`, `useConversationActions`; the chime in `presentation/dom/notificationChime`. `InboxPage` (173 → 63) = `InboxNotices` (signed out, empty, waiting) + `useInboxSelection` + `usePhoneWidth`. The list row = `RowThumbnail`, `ReadTicks` over `rowStatus`. `MessageInput` moved unchanged (`git mv`).
  - Shared `Conversation` type aligned with the one the app passes (`propertyId` optional, `lastMessageAt`); type only.
  - Registered in `MIGRATED`/`MODULES` (legacy: `context/AppContext`, `constants`, `config/mediaConfig`, `components/shared/UserAvatar`, `utils/currency`, `utils/slug`). `routePreload` uses the `@/src/...` entry path.
- Intended changes: the photo upload uses the HTTP client (401 refresh, the same request otherwise; the old raw fetch sent `Bearer null` when signed out); the typing indicator's timer follows the latest signal (an older 3 s timer no longer hides a newer one, and it is cleared on close); the socket handler reads the current conversation and property instead of the ones from when the room was joined; the 5 s alert timer and the 100 ms hand-off timer are cleared on unmount; a failed quick reply no longer leaves an unhandled rejection (the error dialog is unchanged).
- Kept: the conversation list, unread counts, `deleteConversation` and `ADD_MESSAGE`/`MARK_CONVERSATION_AS_READ` stay in `AppContext` (B8g); the thread is still loaded in an effect, not a query.
- Validation: type-check, lint, boundaries (49 modules) clean; vitest 673 files / 5,279 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs, entry 222,907 B, up-front 1,900,913 B, both slightly down); 59/59 smoke routes (inbox renders the same signed-out text). Not checked signed in.
- Next: B8d promotions + promo.

**Merge of main (2026-12-23).** `origin/main` (36 commits, up to `d51cb35bc`: search filters in the URL with nuqs, server-side search and map clusters, saved-search matching on the server, monthly listing limits for every plan, the redesigned agents/agencies/business directories) merged with a merge commit (no rebase). Ported into the layers:
- **search:** main's `useSearchPage` and its hooks live in `presentation/hooks/`, the queries in `presentation/queries/`; the index exports `openSearch`, `lastSearchFilters`, `openUnfilteredSearch`, `parseBounds`, `areaTarget`, `openSavedSearch`; `search.page.ts` exports `useListingsPage`, `RENT_DEFAULTS`, `VILLA_DEFAULTS`, `MoreMatchesNote`. The split page parts take main's `matchCount`, server clusters, the error notice with retry, and `MoreMatchesNote`. The branch's own client-side pipeline (`searchUrl`, `savedSearchDraft`, `countryTargets`, `hooks/listing-search/*`, most of `hooks/search-page/*`) is deleted: main replaced it. Main's domain files used `@/shared/...`; they now import `@/src/shared/...` (same modules).
- **rental, villas:** the hooks are main's wrappers over `useListingsPage`; the split page parts read `criteria`, `localFilters`/`applySheet`, `matchCount`, `isError`/`retry`. `villaFilterCount` → villas `domain/`, `useVillaCollection` → `presentation/flows`. Dead `useRentalSearchBox`/`useVillaSearchBox` deleted.
- **properties:** `getMapClusters`, `PropertyListOptions = { limit?, extra? }`, `originalListingUrl`/`similarListings` in `domain/`, `useRelatedListings`; `useClosedProperties` and `ExternalSourceBadge` removed (main removed them).
- **saved:** counts and listings API, `useSavedSearchResults`, `SavedSearchResults`/`SavedSearchMap`; `useAddSavedSearch` replaces `AppContext.addSavedSearch`; dead `domain/searchArea` deleted.
- **map:** `serverClusters` and `mapFloorCount` in `domain/`; `CLUSTER_FIT_PADDING` in `domain/clusterCamera`.
- **pricing, subscription:** monthly limits in `listingUsage` (no `isYearly`), `upgradeCards`, `noSubscriptionOffer`, the plan texts; `weeklyPromotionPrice` → pricing `domain/`, `PromotionWeeklyPrice` exported. Legacy copies main still edited (`components/shared/SubscriptionManagement`, `NoSubscriptionView`, `PromotionOfferModal`, `AgencyManagementSection`, `useUpgradeOptions`, onboarding) stay deleted; their changes were carried into the split files.
- **agents, agencies, business-directory, events:** main's new directory pages ported as `presentation/` parts; `AGENT_QUICK_SEARCHES`/`AgentQuickSearch`/`AgentSearchField` exported from agents; event date ranges in `src/shared/search/events`. `HeroFigure` → `src/shared/components`.
- **seller, developments, home, account:** main's `MarketInsightsAnimation`, optional floor count, `useDevelopments` infinite query, hero counts, `UserListingsSuggestions` (through the properties/property-details indexes).
- **Test edits.**
  - Path only: `useServerClusters`, `MoreMatchesNote` (→ search `tests/`), `weeklyPromotionPrice`, `marketInsights`, developments tests, `useRentalSearch`/`useVillaSearch` (main's tests), `villaCollection`.
  - Harness: `useSaveSearch` and main's rental/villa hook tests mock `@/src/features/saved`; the properties mocks are partial; `propertyDetailsPage.characterization` mock gains the new properties exports (inert); `searchPage.characterization` page stub gains `matchCount`/`mapClusters`/`isSearchError`/`retrySearch`; `saved.characterization` stub answers the counts/listings endpoints; `property-info-attributes` i18n mock gains `initReactI18next`; the two villa filter tests build the old starting filters inline (`initialVillaFilters` is gone).
  - Intended (main's behaviour): a yearly plan counts this month's listings and offers "request more" near the limit; the fallback plan text is "{listingsLimit} listings per month"; villa country options carry the key (`albania`); the card's city link goes through `openSearch` (`/search?q=…&country=…`) instead of app state; the saved-search example is saved on the server; `getProperties(…, { limit, extra })`; search `layers.test` (main's) also allows the pure shared modules this repo's `PURE_SHARED` lists.
  - Retired (pinned to code main replaced; main's own tests cover the new code): `useSearchPage`, `useRentalSearch`, `useVillaSearch` characterizations; `agentsPage`, `agenciesList`, `directoryPage` characterizations (main's `AgentsPage.test`, `AgenciesListPage.test`, `BusinessDirectoryPage.test`); the searchDomain describes for `countryTargets`/`searchUrl`/`savedSearchDraft`/`narrowToMapView`; villaSearchDomain except `lowestListedPrice`; saved "search area"; the `useClosedProperties` describe; `rentHandoff`, `rentalFiltersDomain`, `agentDirectory` (main deleted the code).
- Validation: type-check, lint, boundaries (48 modules) clean; vitest 671 files / 5,243 tests (1 skipped), 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 223,168 B, up-front 1,901,174 B: growth is main's nuqs and search code; main itself builds to 1,968,218 B up-front); 59/59 smoke routes. Not checked signed-in in a browser.
- Next: B8c messaging + conversations.

**Merge of main (2026-12-13).** `origin/main` (80 commits) merged into this branch with a merge commit (no rebase). Main's edits to files this branch had moved or split were ported by hand; main's new files were moved into the layers:
- listing-events: `nearby/` → `domain/nearbyRules` (+ `NearbyEventListing`), `presentation/nearby/`, `NearbyEventDialog.lazy.ts`; `eventFeedApi` and auctions' `auctionApi` return raw rows, the hooks map them with `transformBackendProperty`; new keys in `data/listingEventKeys` (same shapes as main); `visitorLocationApi` keeps its same-origin `fetch` (commented exemption).
- developments: `refreshResidenceViews` → `presentation/hooks` (index export), `inventoryLayout`/`nameTags`/`unitStoreys` in `domain/`; auctions `api/` → `data/`, `hooks/` → `presentation/hooks/`; legal `PrivacyLocationSection` → `presentation/components/`; seller `listingEventControls`/`listingTimes` in `domain/`.
- New public exports: listing-events `EventIcon`, `formatEventMoment`, `listingEventKeys`; auctions `ManageAuction`; open-houses `ClockTimeField`; business-directory `useVisitorLocation`; developments `refreshResidenceViews`, `formatPrice`.
- Loan maths moved to `src/shared/finance/loanMath` (financing re-exports it) so calculators' domain stays feature-free; `src/shared/finance` and `src/shared/utils/clockTime` added to `PURE_SHARED`. `financing` (main's new feature, already layered) registered in `MIGRATED`/`MODULES`.
- Main's intended behaviour changes carried over: the mortgage calculator is replaced by financing (old calculator, its tests and snapshots removed); rent-vs-buy and viewing slots use the shared loan maths / clock-time functions; article image upload goes to `site-content` via `uploadMedia` (contract test updated); time fields are 24-hour `ClockTimeInput`s (the luxury-villa characterization test now expects the check-in time in `listingData`); the privacy page has the location section (snapshot updated).
- Lint fixes in main's code: a literal BOM and non-breaking spaces written as `\uFEFF`/`\u00A0` escapes (same strings).

**B8b-3 — pricing (2026-12-20).**
- `7fb1b21d2`: 40 characterization tests (34 for the state hook: requests, URL tab and offer, products per tab, plan selection rules, the checkout for plans/promotions/offers/agency featuring, payment results and the game code, active/disabled plans; 6 for the page wiring). All pass unchanged after the refactor; the hook test's import follows the move (path only) and one `let` became `const` (lint).
- Refactor:
  - `domain/`: `pricingTypes`, `planLevels` (plan ladder, active and disabled plans, agent check), `planSelection` (`choosePlan` → sign in / notice / agency dialog / checkout), `promotionPricing` (fallback prices, the three checkouts), `gameDiscount`, `productCatalogue`, `pricingFormat`, `offerColors`, `agencyPlanColors` (40 unit tests).
  - `data/`: `pricingApi` on `apiRequest` (same paths; the listings call keeps the token), `pricingKeys` (same shapes: `['products']`, `['promotionPlans']`, `['userListings']`).
  - `presentation/`: `usePricingPage` (same return shape) over `usePricingData`, `usePlanCheckout`, `usePromotionChoices`; the page made of `page/` parts sliced from the old JSX; `ListingPickerPanel`, `ListingChoiceGrid` and `DurationPills` shared by the promotion and offer sections; `ProPlanCard` + `proPlanStyles` for the two Pro cards; `SpecialOfferCard`, `AgencyPlanCard`, `PromoTierGrid`. Largest file now 118 lines (`EnterprisePlanCard`, unchanged).
  - Deleted: the unused `useInvalidatePricingData` and the unused fields of `usePricingPageData` (`refetchAll`, per-query refetch/error flags); the Enterprise "already subscribed" branch that did the same as the other one.
  - Registered in `MIGRATED`/`MODULES` (legacy: `context/AppContext`, `constants`, `components/shared/Footer`, `config/mediaConfig`). The index also exports `Product` and `pricingKeys`.
- Test edits: path only in `agency-enterprise-plan`, `pricing-empty-state`, `pricing-product-catalogue` (the latter now imports `Product` from `domain/pricingTypes`). Harness: `agency-enterprise-plan`'s `t` stub is typed as i18next's `TFunction`, which the sections' `t` prop now is (it was `any`).
- Intended changes: the three raw fetches use the HTTP client (the listings call gains the 401 refresh; the public calls send the same request); a listing row without an id maps to `''` instead of `undefined`; the plan icons map moved to `presentation/` (it reads the runtime icon list).
- Validation: type-check, lint, boundaries (49 modules) clean; vitest 648 files / 5,193 tests, 0 failing; build OK (285 prerendered, 152 sitemap URLs, entry 220,124 B, up-front 1,878,461 B); 59/59 smoke routes (pricing renders the same text length). Not checked signed-in in a browser.
- Next: B8c messaging + conversations.

**Merge of main (2026-12-20).** `origin/main` (87 commits, up to `b7740aece`) merged with a merge commit (no rebase). Main's edits to files this branch had moved or split were ported by hand into the split files; main's new files were moved into the layers:
- **Flat redesign** (main removed gradients, pulses, sparkles icons and decorative orbs; `shadow-2xl` → `shadow-lg`, `font-black` → `font-bold`) ported into the split components of agencies, agents, account, subscription, credentials, saved, business-directory, property-details, seller, search and developments. `AgenciesBackdrop` deleted, `AgentsPageBackdrop` keeps only its CSS, `SavedEmptyState` lost its spheres, `DirectoryHero` is flat and now holds the stats.
- **Valuation V2** is the default page; V1 lives on as `LegacyValuationSection` (shown when no market runs V2). `valuationV2Api`/`referralApi` use `@/src/infrastructure/api`; the V2 keys sit in `data/valuationKeys`.
- **Quick filters**: `QuickFilterBar` and the quick-filter domain live in search (exported with `SALE_QUICK_TYPES`/`RENTAL_QUICK_TYPES`); search, rental and villas pass it to the map dock through `handleFiltersPatch` (villas drop `propertyType`/`listingType` from a patch).
- **Rental URL filters**: main's `rentalUrlFilters` is `rental/domain/rentalUrlFilters`; the rental page now also reads `?city=`, `?country=`, `?propertyType=` (main's change).
- **Seller extra spaces**: main's balconies/terraces/parking/hallways fields are wired into the split `listingForm`/`listingPayload`/`listingValidation`/`listingFromProperty`; `ExtraSpacesSection` renders after the room fields; `src/shared/property/spaceItems` is in `PURE_SHARED`.
- Backend: `shared/http/coded.ts` added for main's coded errors. Duplicates in legacy `types.ts` removed. Boundaries legacy lists gained the imports main's code needs (valuation `config/mediaConfig`, `config/mapStyles`, `utils/balkanLocations`; room-styler `config/legacyCloudinary`; search `components/ui/liquid-glass-button`; villas `utils/bedroomFilter`).
- **Test edits.** Path only: `extra-space-search`, `listing-feed-row`, `explorerFlow`, `RouteErrorPage`, `HomePage.characterization` (mocks), the quick-filter tests (`tests/i18nMock`), the seller extra-space tests. Harness: `HomePage.characterization` adds `initReactI18next` to its i18n mock. Intended changes from main: the seller placeholder test checks `.glass-fieldset[aria-busy]` instead of a pulse; the account unread dot is found by `.bg-red-500.rounded-full`; the `useListingForm` snapshot gained the extra-space fields; the valuation page tests wait for the V1 form behind the config request, and the report snapshot's header text is V2's marketing header (the report body is unchanged).
- Validation: type-check (frontend and backend), lint, boundaries (48 modules) clean; vitest 645 files / 5,133 tests, 0 failing; build OK (285 prerendered, 152 sitemap URLs; entry 220,118 B, up-front 1,878,460 B, the growth is main's new code); 59/59 smoke routes.
- Known divergence: the agencies specialties `TagListCard` still uses a sparkles icon.

**B8a — analytics + view-stats (2026-12-14).**
- `7b0b398ed`: characterization tests for the page and `useTrackView` (10), written against the old code and unchanged after (one type annotation added on the beacon mock, harness only).
- Refactor:
  - `view-stats` is merged into `analytics` (its hooks wrap the analytics API, and the page used the hooks: a cycle). `useTrackView` and the stats hooks are exported from the analytics index; agencies, agents and property-details import it there; their test mocks follow (path only).
  - `domain/`: `viewStats` (the API shapes), `periods`, `dashboardView` (error key from the status, retry rule and back-off, chart fallbacks, max views), `propertyRow`, `analyticsFormat` (+ `notLiveStatus`).
  - `data/`: `viewStatsApi` as plain functions (same paths and bodies), `viewSession` (the per-tab id), `analyticsKeys` (same shapes). The CSV save moved to `presentation/dom/downloadBlob`.
  - `AnalyticsPage` 836 → 80: `useAnalyticsDashboard`, `useAnimatedCounter`, `dashboard/` (backdrop, signed-out card, hero, quick stat, error, stats grid, insights, listing section and its states), `sidebar/` (top performers, Pro charts, needs attention, plan card). `PropertyRow` 251 → 135 (`row/RowPhoto`, `RowEngagement`, `RowViews`). Dead `Header` and the barrels deleted; unused `PremiumUpgradeBanner.onUpgradeClick`, `QuickStat.color` and `HourlyHeatmap.quietHours` removed.
- Intended changes:
  - the stats retry and the error text read the HTTP status, not the message (`statusCode`): a 500 now says "server error" where the old text match fell back to "load failed";
  - the rental figures use `useMyListings` (same request, shared cache; it gains an `enabled` option, default on) instead of an effect;
  - the back and CSV buttons get names (`common:back`, `analytics:report.exportCsv`, existing keys).
- Open item (pinned by a test, not changed): the page asks for the dashboard and listing stats before it checks for a user, so a visitor sends two requests that answer 401.

**B8b-2 — subscription (2026-12-14).**
- `d4c7e05e2`: 55 characterization tests (36 for `SubscriptionManagement`: loading, no-subscription offer, plan card, usage, pending/cancelled notices, cancel/restore, request more listings, upgrade confirm and checkout, agency team codes and email; 19 for the expiry hook and dialogs: warning window, dismissal storage, expired dialog phases, reactivate and fallback checkout). All pass after the refactor; two edits are path only (the management test imports `SubscriptionManagement.lazy`; the account test's mock follows the same entry).
- Refactor:
  - `domain/`: `subscriptionTypes`, `plans`, `subscriptionDetails`, `upgrades`, `upgradeCards`, `listingUsage`, `noSubscriptionOffer`, `agencyTeam`, `expiryReminders`, `productLabels` (16 new unit tests).
  - `data/`: `subscriptionApi` (on `apiRequest`, same paths and bodies; `unlessRefused` keeps the old "a refusal continues, a network error stops" rule), `expiryCheckApi`, `expiredDialogStorage`, `expiryWarningStorage` (same keys). The last three are split off so the eager expiry hook does not pull the management API into the entry.
  - `presentation/management`: the page, 8 hooks and the views sliced from the old JSX unchanged; `upgrade/` takes `UpgradeOptionsGrid`/`UpgradePlanCard` (moved with `git mv`). `presentation/expiry`: `useSubscriptionExpiry`, `useReactivation`, both dialogs.
  - Entries: `SubscriptionManagement.lazy` (new; the account tab imports it lazily), `SubscriptionExpiryModals.lazy`.
  - Deleted: `components/shared/SubscriptionManagement.tsx`, `upgrade-plan-card/{index,useUpgradeOptions}` (with the unused `validateUpgradeOption`/`sanitizeUpgradeOption`), the old expiry hook and modals.
  - `src/shared/utils/featurePlaceholders` added to `PURE_SHARED` (no imports). Stale lint entries for `PaymentWindow` and `SubscriptionManagement` removed.
- Intended changes: the raw fetches use the HTTP client (401 refresh, CSRF); the copy (2 s), email-sent (3 s) and request-more close (2 s) timers stop on unmount; a late agency response for an earlier agency is ignored; the plan details and upgrade list recompute when `isEnterpriseTier` or the agency change; the subscription tab is its own lazy chunk; the products request runs per role (a refusal still gives an empty list).
- Open items (pinned, not changed): the usage card never reads `listingsPerMonth`; "Renew now" also counts as dismissing the expired dialog; the loads are effects, not TanStack queries yet; `/auth/me` is called through a local copy until auth (B8g); `UpgradePlanCard` (186 lines) and `PlanFeatures` (159) are still above ~150; the `userId` prop is unused. Not checked signed-in in a browser.
- Next: B8b-3 pricing.

**B8b-1 — payments + the checkout window (2026-12-14).**
- `41b6e9f94`: 28 characterization tests for `PaymentWindow` (sign-in check, conflict views, the "coming soon" card with coupons and free activation, and the paid checkout behind the launch switch: popup, dev-mode note, polling for both providers, popup-blocked redirect, errors). To reach the paid checkout, the `PAYMENTS_COMING_SOON` and dev-mode switches moved into `payments/domain/paymentsLaunch` (same values). `e47a7a274`: 12 tests for `PaymentSuccess`/`PaymentCancel`. All 40 pass unchanged after the refactor (the window's test imports the new entry, path only).
- `5bf2ec00e` refactor:
  - `domain/`: `checkout`, `paymentCountry`, `paymentReturn`, `paymentsLaunch`; `data/`: `paymentApi` (on `apiRequest`, same paths and bodies, code still encrypted), `pendingPaymentStorage`.
  - `presentation/checkout`: `PaymentWindow` + `usePaymentWindow`, `useDiscountCode`, `useCheckoutSubmit`, `usePaymentPolling`, and the views, sliced from the old JSX unchanged. `presentation/return`: `PaymentSuccess` (`usePaymentReturn`, `useAgencyAfterPayment`, `useCopiedIndex`, cards) and `PaymentCancel`.
  - Entry `PaymentWindow.lazy`; agencies, pricing, subscription and `SubscriptionManagement` import it (mocks follow, path only).
  - Deleted (no callers): ten functions of the old `paymentApi`, `config/paymentConfig.ts`.
  - `serverMessage` moved from account to `src/infrastructure/api/apiErrors` and shared.
- Intended changes: the checkout's raw fetches use the HTTP client (401 refresh, CSRF); the polling sees the popup and current state (it captured a stale null), so the "window closed" messages and the time-out error appear (behind the launch switch, not visible today); the popup watcher and copy timer stop on unmount.
- Open items (pinned, not changed): the coupon box stays expanded across a close; `userRole`, `userEmail` and `onEnterpriseSelected` are passed by callers but not used; the upgrade cards (`components/shared/upgrade-plan-card`) are used only by `SubscriptionManagement` and move with it in B8b-2.
- Next: B8b-2 subscription, then B8b-3 pricing.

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

**Done (B3), Tier B for the standalone tools** (one commit per feature, characterization tests first in `e0faa97`):

| Feature | domain/ | data/ | presentation/ | Tests |
|---|---|---|---|---|
| calculators | `mortgageMath`, `rentVsBuy`, `mortgageProfiles` | — (no API) | page; MortgageCalculator 62 lines, RentVsBuyCalculator 86 lines, split into `mortgage/` and `rentVsBuy/` parts + 2 hooks | 5 characterization + 16 domain (golden values from the old maths) |
| valuation | types, `marketReference` (+ benchmark rules), `valuationHistory`, `valuationForm`, `valuationReport` | `valuationApi`, `valuationKeys` (same shapes), `valuationHistoryStore` (localStorage I/O only) | page = SEO + hero + form/result + history + intro; form, result and market panel split by section; flow, form, location-search and market hooks | 5 characterization (2 added on the old code: full request body, full report) + 16 domain/store |
| room-styler | `roomStyles`, `roomStyler` (quota, style set, limit message, file name) | `roomStylerApi` (out of `services/geminiService.ts`), `roomStylerKeys` (out of `src/shared/query/queryKeys.ts`, same shape) | modal = header, stage, notices, style picker, footer + `useRoomRestyle` | 4 characterization + 4 domain |
| videos | types, default settings (request field order), file-name/header rules | `videoApi`, `videoKeys` (`['videoPreview', id, format, duration]`) | VideoGenerator 527 → 123 lines: options form (format picker, choice grids, preview info), ready state, platforms | 4 characterization + 4 domain |
| comparison | best value per row, land rule, best-cell rule | — | modal 243 → 36 lines: cards (mobile) + table (desktop), `useComparisonRows` | 3 characterization + 3 domain |
| guides | `guideSchema` (JSON-LD and description, pinned by tests) | `countryGuides.js` stays at its path (functions/ and scripts/ import it) | page routes between `GuidesIndex` and `CountryGuideView` | 2 characterization + 3 domain |
| legal | — | — | pages in `presentation/pages`; one `LegalPageHeader` for the 4 policies; dead `handleNavigate`/`AppView` and the ignored `LegalFooter` `onNavigate` removed (ContactUsPage no longer passes it); `manualChunks` regexes follow the new paths | 8 characterization |
| hints | catalogue, picking, grouping, device fit, page rules | — | browser reads in `presentation/dom/`; store, hooks, components | 2 existing files moved to `tests/` (imports only) |
| achievements | types, "optional on a profile" rule | `achievementApi` (typed narrowing instead of `any`) | — | 4 characterization + 1 domain |

- All 10 layered features are in `MIGRATED` (eslint) and `MODULES` (`check:boundaries`), each with the legacy files it still uses listed in `TRANSITIONAL_LEGACY` (with the reason; B9 removes them).
- No `any`, no new legacy imports, no URL, request, query-key, translation-key or SEO change. All characterization snapshots unchanged after the refactors.
- FEATURE_INVENTORY.md regenerated. LOC grew with the tests and the split files (the 9 features: 9,073 → 10,983 incl. tests). `AppContext` 1 → 2 in room-styler and valuation is the characterization tests' mock (production still 1 each). Raw `fetch` in videos 1 → 0 (the dead TikTok resolver).

**Build after B3** (same method as B2, the JS sizes Vite reports): total JS 17,543.6 → 17,543.3 kB in 242 chunks; main entry 204,791 → 204,785 B; the same 11 eager preloads; `MortgageCalculatorPage`, `ValuationPage`, `BuyingGuidesPage`, `AboutPage` and `legal-*` chunk names kept (the legal pages were renamed afterwards, see below); 285 prerendered files, 152 sitemap URLs, 251 precache entries; CSS 648.09 → 647.85 kB (no class used by a rendered element lost: checked token by token). 59-route smoke on `vite preview`: 0 errors, same text length on every B3 page; scripted pass: mortgage submit + term change, valuation advanced options, privacy back button.

**Correction to the B2 note:** "legal chunks not preloaded" held for terms, cookies and refund, not for `legal-privacy`: Rollup moved the shared `SEO`, `AppLink`, `utils/slug` and `shared/config/contact` modules into that manual chunk, so the entry preloaded it (a B2 rebuild showed the same).

**Fixed after B3 (`vite.config.ts`):** the four `legal-*` manual-chunk rules are gone. Each legal page is its own lazy chunk named after its entry (`PrivacyPolicyPage`, `TermsOfServicePage`, `CookiePolicyPage`, `RefundPolicyPage`), like `AboutPage`. Measured on the built site:

| | Before | After |
|---|---|---|
| Downloaded up front (entry + modulepreloads) | 1,901,873 B, 11 preloads incl. `legal-privacy` (62,678 B) | **1,849,512 B** (−52,361 B), 10 preloads, no legal chunk |
| Main entry | 204,785 B | 215,102 B (now holds `SEO` and `utils/slug`, which it needs) |
| Total JS (Vite-reported) | 17,543.3 kB, 242 chunks | 17,545.6 kB, 250 chunks (`AppLink`, contact, Breadcrumbs, FAQSchema, legal footer/header now small lazy chunks) |
| Rollup warnings | 13 re-export warnings | the same 13 |

285 prerendered files and 152 sitemap URLs (legal titles and canonicals unchanged); 59-route smoke 0 errors; the home page requests no legal chunk; opening /en/privacy fetches `PrivacyPolicyPage`, `LegalFooter` and `LegalPageHeader`.

**Done (B4), Tier B for engagement** (characterization tests committed on the old code before each refactor):

| Feature | domain/ | data/ | presentation/ | Tests |
|---|---|---|---|---|
| auctions | `auctionDraft` | — | AuctionFields, mode picker | existing test moved to `tests/` |
| open-houses | types, draft, RSVP rules, error keys, formatting, ICS text | `openHouseApi`, `openHouseKeys` (out of the shared `queryKeys.ts`, same shapes) | components, hooks; the ICS download in `presentation/dom/downloadIcs` | 3 existing files moved; ICS golden test |
| listing-events | events, formats, week/weekend ranges, search params, announcement rules | `eventFeedApi` (raw rows; the hook maps them), `listingEventKeys` (same shapes) | dialog, persisted store (storage key unchanged), banner, chips, home section | 3 existing files moved; the search integration test is in `src/tests/listingEventsSearch.test.ts` |
| contact | `contact` (inquiry body, topic from the URL) | `contactApi` (out of `apiService`; the advertising image upload uses the new `publicUploadRequest`) | page 376 → 106 lines: info card, quick help, messaging apps, `useContactRequest` | 6 characterization + 2 domain |
| inquiries | `inquiry` (bodies, problems, listing reference, agent id) | `inquiryApi` (out of `apiService`; VillaBookingModal imports it through the index) | both modals share `useInquiryForm`; preview, form, type picker split out (PropertyInquiryModal 149, AgentInquiryModal 214 lines) | 7 characterization + 6 domain |
| notifications | notification list rules, push rules, e-mail preferences | `notificationApi`, `pushApi`, `emailPreferencesApi` | NotificationCenter (lazy entry for the header) → `useNotificationCenter` + panel + item; push hook 340 → 142 lines; settings split into rows; `notificationService` moved in | 4 + 8 characterization + 19 domain |
| saved | `savedHomes`, `savedSearches`, `searchArea`, `searchAlerts`, `groupHomes`, `exampleSearch`, `savedAgency` | `savedApi` (alerts, delete-all, rename out of `apiService`), `savedKeys` (`['saved','homes']`, `['saved','searches']` kept; `agents`, `agencies` added) | see below | 9 characterization + 14 domain |

**Saved: TanStack Query is the only store.** `AppContext` lost `savedHomes`/`savedSearches`, 6 reducer cases and 3 functions. The session still loads both lists once per sign-in with `getMyData()` and seeds them into the query cache (`seedSavedLists`); sign-out, session expiry and a failed social sign-in empty them (`clearSavedLists`). The queries are `enabled: false` with `staleTime`/`gcTime: Infinity`, so they never fetch by themselves: the requests are exactly as before. The 12 consumers use `useSavedHomes`, `useIsSavedHome`, `useToggleSavedHome`, `useSavedSearches`, `useAddSavedSearch` from the saved index. SavedHomesPage 494 → 127 lines, SavedSearchesPage 367 → 98, SavedSearchAccordion 507 → 76. The two hero banners moved in from `components/shared` (only saved used them). The 9 characterization tests passed unchanged; no assertion changed anywhere (the developments drawer tests needed no edit). `services/apiService` keeps `getMyData` and its two loaders until the auth move (B8).

**Other changes:** `localDateTime` moved to `src/shared/utils/dmyDate`; `PURE_SHARED` (`dmyDate`, `intlLocale`, `validation`, `src/shared/types`) may be imported by `domain/` and `data/`; `publicUploadRequest` added to the HTTP client (no token, CSRF bootstrapped, same errors as `uploadRequest`). **One intended behaviour change:** the ICS export left `;` unescaped (the code and its test wrote `'\;'`, which in a JS string is just `;`); it now writes `\;` as RFC 5545 requires (stated in `5e8ccd8`).

**Build after B4** (same method, against the privacy fix): downloaded up front 1,849,512 → **1,847,752 B**, the same 10 preloads; main entry 215,102 → 213,072 B; total JS 17,545.6 → 17,548.7 kB, 250 → 252 chunks; Rollup re-export warnings 13 → 11 (the two saved ones are gone, none new); 285 prerendered files, 152 sitemap URLs.

**Smoke (59 routes, `vite preview`):** 0 errors. Against a rebuild of `efc4c9b` run the same day, every page's text length is identical except the home page, which varies run to run on both builds (6,666 / 6,692 / 6,710 on the old build). An earlier comparison against the stored legal-fix run showed −212 characters on routes 30–59; the same-day rebuild showed that was the stored run's conditions, not a change.

**Signed-in pass** (dev server + local backend, in-memory DB seeded as in Phase 2, placeholder secrets as env vars), scripted with Playwright, 17/17:
- sign-in loads `/favorites` and `/saved-searches` once, and once per full page load after it (7 loads → 7 + 7 requests; none from the saved hooks);
- heart on a search card and on the detail page sends the toggle and shows as saved; `/saved-properties` lists the new home;
- save search from search, villas and rentals sends `POST /saved-searches`; `/saved-searches` lists it and opening it sends the `PATCH …/access`;
- the notification bell opens its panel; the property inquiry and the contact form are sent; after sign-out no saved homes show; no page errors.
- Not covered by the script: the developments drawer heart and the agent inquiry (both have component tests; the drawer E2E specs fail before B4 too).

**E2E** (same setup, developments seeded):
- Chromium: 92 passed, 9 failed, 29 skipped. The 9 are exactly the pre-existing ones (agent edit button, 3 auth-modal selectors, 2 id-obfuscation S12, new-listing prompt, 2 residence explorer). The Phase 2 run's blog tag-filter failure passes now.
- Mobile: 90 passed, 5 failed, 35 skipped: the 4 pre-existing plus `residence-explorer.spec.ts:156` (phone sheet). That test is **flaky under load, before B4 too**: alone 3/3 pass on B4; with the spec repeated in parallel the pre-B4 build passed 7 of 12 and B4 9 of 15. It drives a velocity gesture with 20 ms steps. Recorded as flaky, not changed.
- Found while scripting: `PropertyInquiryModal` has no `role="dialog"`/label (the same before B4); added to the open items.

**Done (B5a), Tier B for `business-directory`** (characterization tests committed on the old code first, `6a49e8801`: the create body, the edit PUT with clears, `isActive` and the logo upload, the phone error, and the directory page's requests, tabs, pagination and create gate):
- Layers: `api/` → `data/`; the pure utils → `domain/` (plus new `listingForm`, `directoryFilters`, `imageFile`, `mapCoords`); `drawShareCard` → `presentation/dom/`; tests → `tests/`. The `data/` and `components/` barrels are gone; `presentation/hooks/index.ts` stays (outside tests mock it). `businessDirectoryKeys.routeUnknown()` replaces the inline `['…','route','none']` key, same shape.
- **One form:** Create (1,275 lines) and Edit (1,322) are thin wrappers over `BusinessListingForm` + `useBusinessListingForm` (`useListingFields`, `useListingImages`) and 18 section components. Each keeps its draft key, `edit-` ids, copy keys, buttons, status card and reset. Payloads come from `buildCreatePayload` (filled fields only) and `buildUpdatePayload` (every field, cleared ones empty), unit-tested.
- **Splits:** `BusinessDirectoryPage` 748 → 174 lines (`useDirectoryResults`, `useVoiceSearch`, `directory/*`); `BusinessDirectoryMap` 441 → 106 (`useGeocodedListings`, `map/*`; its `exhaustive-deps` disable is gone, the listings are read through a ref); `MyBusinessListings` moved in from `components/shared` (`MyBusinessListings.lazy.ts`, card, states, `useMyBusinessActions`; it uses `categoryGradient` instead of its own copy of the table).
- **Lint fixes the stricter rules found:** an unused index in `lanyardMembers`; `useShareCard` built a new `File` each render, which re-created `shareFile` every time (now memoized).
- **Chunking:** merging the forms first put the shared form body in the `BusinessDirectoryPage` chunk, so editing from My Account downloaded the directory page (142 kB). The page now lazy-loads the create form (`ListingFormSkeleton` while it loads), so the body is its own chunk, which Rollup named `listingFormVariant`. Edit path 38.0 → 40.2 kB; directory page chunk 137.9 → 105.6 kB.
- Outside tests changed by path only: `my-businesses-drafts.test.tsx` (import from the `.lazy` entry), `BuilderBusinessLink.test.tsx` and the drafts tests (deep paths). No assertion changed.

**Build after B5a** (same method): downloaded up front 1,847,752 → **1,847,621 B**, the same preloads; main entry 213,072 → 212,941 B; total JS 17,548.7 → 17,519.8 kB, 252 → 253 chunks; the same re-export warnings (none new); 285 prerendered files, 152 sitemap URLs.

**Smoke (59 routes, `vite preview`):** 0 errors. Every route shows +212 characters (the cookie banner and splash text in the page text) against the stored B4 run, the legal pages included, and account/login/register differ the same way on unrelated routes: the stored run's conditions, as B4 found the same way. The business pages render the same hero, tabs, categories and footer.

**Signed-in pass** (dev server + local backend, in-memory DB, dev admin seeded, placeholder secrets), Playwright, 20/20 (two checks of the first script were rewritten after a selector mistake and an empty tab, then passed):
- `/business-directory/new` opens the lazy form; create sends one POST with only the filled fields and lands on the "mine" tab.
- Account → My Businesses lists it; Edit opens in place filled from the listing; clearing the description and hiding it sends `PUT` with `description: ''` and `isActive: false`; the card says Inactive; re-enabling sends `isActive: true` and keeps the clear.
- The directory asks for `page=1&limit=20`; the Individuals tab sets the URL and `listingType=individual`; the map shows "1 on map"; no uncaught page errors.

**B5b done.** Characterization tests on the old code: `ede3d102d` (the agency page's role matrix, the agencies list, agents, the dashboard layout, scoring golden values).

*Done, commit "refactor(agencies)": `agencies` is layered (Tier B) and registered in `MIGRATED` and `MODULES`.*
- `domain/`: types, permissions, members, coupons, gradient (one preset list, replacing 3 copies), edit form, stats, geocode, scoring, leave-agency, join requests, plus `agencyManagement`, `agencyDirectory`, `enterprisePlan`, `agencyCheckout`. The scoring's icon names are a local `ScoringIcon` union (domain may not import the illustrations).
- `data/`: `agencyApi` (every agency endpoint; the 11 raw fetches of the old page, the coupon redeem, logo/cover uploads, featured subscription, `startAgencyCheckout`), `couponApi`, `agencyKeys` (old shapes kept; `page`, `coupons`, `achievements`, `favourite`, `featuredSubscription`, `geocode`, `myJoinRequests`, `dashboardJoinRequests` added). The unused `agencyKeys` block in `src/shared/query/queryKeys.ts` is deleted.
- `presentation/`: `AgencyDetailPage` 3,691 → ~130 lines (`hooks/detail/*`, `components/detail/{hero,about,team,properties,edit}`); `AgenciesListPage` 759 → 82 (`useAgencyDirectory`, `useCreateAgencyGate`, `components/list/*`); `AgencyPaymentPage` 626 → 64 (`hooks/payment/*`, `components/payment/*`); `AgencyManagementSection` 748 → 70 (`hooks/management/*`, `components/management/*`); `FeaturedSubscriptionDialog` and `Card` read through `usePublicProducts` (new backward-compatible `enabled` option) and `useFeaturedSubscription`. The create-agency draft helper is in `presentation/drafts/` (it touches storage).
- Tests: 14 + 9 characterization unchanged in their assertions (the list test now wraps the page in a `QueryClientProvider`, harness only); +33 domain tests (`tests/domain.test.ts`); +6 component tests for the management section (`tests/agencyManagement.test.tsx`). `saved.characterization.test.tsx` mocks `FeaturedAgencies` through the agencies index (path only).
- Validation: type-check 0; lint clean; boundaries OK (19 layered modules); vitest 458 files / 3,446 tests, 0 failing. Build, smoke and E2E run once B5b is complete (step 7).

*Intended behaviour changes (each a fix):*
- The old raw `fetch` calls now go through `httpClient`: they gain the 401 refresh and the CSRF header.
- `useUpdateAgency` writes the saved agency into the cache; `useAgency` reads `statusCode` instead of matching the message.
- The agency page loads its coupons again on window focus, for members only (as before, nobody else asks).
- Repositioning the cover or logo says "saved" only when the save worked (it said so after an error too).
- The account's pending join requests were never shown: the old code read `data.requests`, the server sends `joinRequests`. They now show, with `requestedAt` as the date.
- After creating an agency with Enterprise already active, the session's user is set from `/auth/me`'s `user` field (the old code stored the whole response as the user).
- The agency-management error line has `role="alert"`; its "loading agencies" box shimmers.
- The agencies list no longer re-renders on every mouse move (an unused parallax state); sorting is done on the loaded list instead of asking the server again, and the list comes from the query cache when a filter is revisited.
- `FeaturedAgencies` disconnects its observer on unmount.
- The products dialog requests (`/products`, `/products?role=seller`) go through `fetchProducts` like the rest of the site; the unused agent product fetch in the management section is gone.

*Done since, local commits `df8888dcf`, `bcc6b61cb`, `3bf6b233d`:*
- `CreateAgencyPage` 1,096 → 60 lines: `domain/agencyCreateForm` (+10 tests), `hooks/create/{useCreateAgencyForm,useAgencyFormFields,useLogoFile}`, `components/create/*` (hero, stepper, eligibility, 4 steps, nav). Characterization tests unchanged.
- `AgencyCreationModal` 1,055 → 110 lines: `domain/agencyDialogForm` (+10 tests), `hooks/creation/{useAgencyCreationDialog,useDialogFields,useDialogCreate}` (the logo picker reuses `useLogoFile`), `components/creation/*` (header, progress, notices, footer, one per step). Characterization tests unchanged; +3 tests for the new dialog semantics.
- `agency-dashboard` layered and registered: `data/` (requests only), `domain/` (types, `dashboardMappers`, `dashboardFinancial`: +13 tests), `presentation/` (hooks incl. `usePendingJoinRequestCount` on `agencyKeys.dashboardJoinRequests` and `useAgencyLiveUpdates`; the sidebar split into brand, section list, links). Barrels removed. Characterization tests unchanged.
- Validation at `3bf6b233d`: type-check 0; lint clean; boundaries OK (20 layered modules); agencies + agency-dashboard tests 13 files / 136 tests pass. Full vitest, build, smoke and E2E run in step 7.

*More intended behaviour changes (each a fix):*
- The create page's error line and the dialog's field and dialog errors have `role="alert"`.
- The creation dialog is a labelled modal (`role="dialog"`, `aria-modal`, `aria-labelledby`); Esc does what its close button does (closes, or asks first when something was typed).
- The dialog's map follows the chosen city (reopened with a city typed, it could centre on the profile's city).

*Done since, local commit `e26e1eba0` "refactor(agents)": `agents` is layered and registered (21 layered modules).*
- `domain/`: `agentFromApi` (`toAgent`; `toListedAgent` keeps the directory's old shape: record ids, no server score or licence state), `agentProfile` (stats, insights, owner, coordinates, edit form, request messages, colleagues), `agentDirectory` (search incl. country names, filters, order; the country table is a parameter), `agentScoring` and `propertySearch` with structural types.
- `data/`: typed `agentApi` (`searchAgents` and `sendAgentRequest` off `apiService`; dead `getAgentDetails`/`addAgentReview` removed), `agentKeys`, `nominatimApi` (third-party, plain fetch with a lint comment; `osmService` asks differently, so kept).
- `presentation/`: `useAgentProfile` 891 → 155 lines composed of `hooks/profile/*` (fresh agent, listings, circle, saved, achievements, credentials, outreach, edit, share); `AgentsPage` 1,063 → 128 (`hooks/directory/*`, `components/directory/*`). `MarketReportModal` reads `useCityMarketData`.
- agencies: `getPublicAgency` (no token, same request as the raw fetches it replaces); `getAgencyAgents` maps `avatarOptions`/`gender`. Agents' `leaveAgency` duplicate removed.
- Tests: characterization assertions unchanged (profile and directory tests render in a `QueryClientProvider`, harness only); +3 domain test files (`agentFromApi`, `agentDirectory`, `agentProfile`).
- Validation at `e26e1eba0`: type-check 0; lint clean; boundaries OK; full vitest 467 files / 3,510 tests, 0 failing.

*More intended behaviour changes:* the directory no longer re-renders on every mouse move (unused state); a testimonial "response" block that read from the translation function (never rendered; the backend has no such field) is removed; the market report is cached while open.

*Done since, local commit `90ae4e044` "refactor(agents): split the profile tabs, side column and header":*
- `AgentProfileTabs` 1,086 → 95 lines (`components/tabs/{overview,listings,reviews}/*`, `ProfileTabBar`, shared `mapMarkers`, `useListingFilters` over the pure `domain/agentListings`); `AgentContactActions` 599 → 103 (`components/contact/*`: contact card, agency card, appraisal, similar agents, credentials, quick stats, the two request dialogs on one `RequestDialog` frame); `AgentProfileHeader` 515 → 82 (`components/header/*`: agency and independent bars, `AccountButton`, `useHeaderNav`, `HeroAvatar`, `HeroInfo`; the hero's agency card is `AgencyMembershipCard variant="hero"` instead of a copy). Props of the three shells unchanged.
- Intended changes: the appraisal and consultation dialogs are labelled modals with Esc and a named 44px close button; the header avatar's load-error state is keyed on the URL instead of reset by an effect.
- +4 test files (`agentListings`, `listingsTab`, `requestDialogs`, `profileHeader`).

*Done since, local commit `78bc68783` "refactor(credentials)": `credentials` is layered and registered (22 layered modules).*
- `domain/`: `credential` (types, private-document rule), `credentialDates` (expiry, time left, DD/MM/YYYY, caret rule), `credentialForm` (checks as translation key + English text, payload with ISO dates), `license` (countries), `agentLicenseForm` (the become-an-agent checks and payload; phone split/join takes the code list as a parameter).
- `data/`: `credentialApi` and `licenseApi` typed (no `any`), `credentialKeys` (new: the licence format hint).
- `presentation/`: `CredentialsSection` 1,150 → 57 lines (header, licence banner + one `LicenseForm` for the red and blue variants, card, empty state, notices, `dialog/*`; `useCredentialEditor`, `useLicenseSubmission`). `AgentLicenseModal` 736 lines moved in from `components/shared` and split (`agentLicense/*`, `useAgentLicenseForm`; largest file 97 lines); `MyAccountPage` imports it from the credentials index. `constants/phoneCountryCodes` is a new transitional legacy import.
- Intended changes: the format hint and the dialog's agency list are queries (the agency list is not fetched in phone-only mode; same request otherwise); the add/edit dialog is labelled, Esc closes it, icon buttons and the visibility switch have names, field errors are `role="alert"` and linked to their fields; the licence dialog's close button is 44px; self-clearing messages stop their timers on unmount; the dead `err.formatHint` branch is removed (the server's message was and is shown).
- +4 test files (`credentialRules`, `agentLicenseForm`, `credentialsSection`, `agentLicenseModal`).
- Validation at `78bc68783`: type-check 0; lint clean; boundaries OK (22 layered modules).

*Step 7, validation of B5b (done):*
- type-check 0; lint clean; boundaries OK (22 layered modules); vitest 475 files (1 skipped) / 3,548 tests, 0 failing.
- **Build found one regression, fixed in `2a6797b26`:** the agency route element (main entry) imported `getAgencyBySlug` from `agencyApi`, so Rollup put the whole module (every agency endpoint) in the entry, +1.9 kB. The lookup is now `data/agencyBySlugApi.ts`. After the fix: main entry 212,941 → **211,478 B**; downloaded up front 1,847,621 → **1,846,162 B**, the same preloads; JS chunks 253 → 262 (the splits), their summed size 15,115.3 → 15,105.8 kB (same method on both logs); the same 7 re-export warnings, none new; 285 prerendered files, 152 sitemap URLs.
- **Smoke (59 routes, `vite preview`):** 0 errors. Against a rebuild of B5a (`5b55c563a`) run the same day, page text matches except: home (its rotating destinations differ run to run) and `/agents`, `/agents/a1`: with no backend the old page showed "No agents found" at once, the new one shows its loading state for ~7.8 s first. **Intended:** the directory is now a query, and queries follow the site-wide retry policy (3 retries, 1/2/4 s) like every other list. Measured: the empty state appears after 7,787 ms.
- **Signed-in pass** (dev server + local backend, in-memory DB seeded with products, dev admin, agencies, properties; placeholder secrets), Playwright, 9/9: the agencies list shows the seeded agencies; the agency page loads by slug and shows its name, also signed in as the seeded owner; the agents directory asks for `limit=100` and settles; the account page renders for the agent; no uncaught page errors.
- **Targeted E2E** (`agency-detail`, `agent-profile`; Chromium and mobile): per browser 2 passed, 15 skipped, 1 failed, exactly as B4. The failure is the pre-existing "edit button when not logged in" (it reads `localStorage` before any page loads). The agency-detail tests skip because their card selector expects links and the cards are buttons (as before B5).
Agencies files still over 150 lines, left for a later pass (each one job, no clear seam yet): `FeaturedSubscriptionCard` 361, `FeaturedSubscriptionDialog` 340, `InvitationCodeModal` 333, `FeaturedAgencies` 273, `AgencyJoinRequestsModal` 252, `AgenciesHeroBanner` 232, `AgencyBadge` 203.

**B5c done (B5 complete).** Characterization tests on the old code: `2d1567f0e` (tab routing and aliases, the buyer redirect, the signed-out card, the viewings badge, security, profile save, role switch, avatar, statistics with sales history and CSV, viewings list and status change).

*`6d6c0097d`: the other features' tabs moved to their owners, unsplit (Tier A), each behind a `*.lazy.ts`:* `MyListings` → seller, `MyPromotions` → promotions, `MyMeasurements` → map, `ViewingRequestsTab` → open-houses (its 2 raw fetches now `data/viewingApi.ts` + `viewingKeys`; the list is a query per status filter, the status change a mutation).

*The `account` feature (refactor commit after `6d6c0097d`):*
- `domain/`: `accountTabs` (tabs, aliases, seller-only tabs), `roles` (pickable roles, the agent and agency blocks, what a switch needs), `passwordRules` (error keys), `loginHistory`, `agentProfileForm` (one user/agent → form → payload mapper instead of 4–5 copies), `avatarOptions` (small core used by `DefaultAvatar`) + `avatarChoices` (the tables, gender adaptation, random), `profileStats` (filters, summary, CSV, who may download, number format), `accountUser`.
- `data/`: `accountApi` (delete account, avatar upload/options, unread-by-types, read-by-types, latest agent) and `profileStatsApi` (subscription, sync stats, my stats, sales history), on `apiRequest`/`uploadRequest` with the same paths and bodies; `accountKeys`. Reused through the owners' indexes: `getPublicAgency`, `getSignedInUser` (agencies), `updateAgentProfile` (agents), `switchRole`, `changePassword`, `getLoginHistory`, and the new `changeEmail` and `setPasswordForSocialUser` (auth, same requests as the old raw fetches), `LICENSE_COUNTRIES` and `useLicenseSubmission` (credentials; the hook now passes the submit result to its callback).
- `presentation/`: `pages/` (`MyAccountPage` 68 lines: sidebar profile, nav, tab content with one shared Suspense fallback, `useAccountTab`, `useViewingUnread`, `useSignInPrompt`, `SignedOutCard`); `profile/` (`ProfileSettings` shell, role selector and hint cards, avatar, gender, personal info, `agent/*` fields, `useProfileForm`, `useRoleSwitch`, `useAvatarActions`, `useAgentRecord`); `security/` (password, login history, delete account, log out everywhere); `stats/` (`ProfileStatistics` 67 lines: `useProfileStats`, `useSalesHistory`, cards, filters, summary, sold card); `avatar/` (`AvatarCustomizer` 732 → 144 lines + its tabs and pickers); `dom/downloadCsv`. Largest file 171 lines (`domain/profileStats`).
- Registered in `MIGRATED` and `MODULES`; transitional legacy imports: `context/AppContext`, `types`, `constants`, `config/mediaConfig`, `utils/currency`, `utils/balkanLocations`, `components/shared/{Footer,DefaultAvatar,SubscriptionManagement}` (`SubscriptionManagement` moves to billing in B8).
- **Intended behaviour changes:** the raw fetches gain the HTTP client's 401 refresh and CSRF (same paths and bodies); effects became queries (unread count, login history, agent record, stats, subscription, sales); the never-rendered agencies list is no longer fetched; a failed profile save reverts the agent form including the address; the avatar's discard confirmation now stacks above the dialog (it was hidden behind it, same z-index and earlier in the DOM: a pre-existing bug); `aria-pressed` on gender and language buttons, `aria-current` on the nav, `role="alert"` on errors, named remove/close buttons; the stats placeholder shimmers (`animate-shimmer`, reduced motion respected); a sold card with 0 beds no longer shows a stray "0"; self-clearing timers stop on unmount; the statistics refresh updates the cache instead of remounting. Dead code removed: `DeleteAgencySection`, join-by-code, an unused avatar upload handler, the agencies effect.
- **Test edits (path only):** the two characterization files import and mock the new paths; no assertion changed. +2 test files (`accountDomain`, `avatarCustomizer`).

*Validation of B5c:*
- type-check 0; lint clean; boundaries OK (23 layered modules, 47 public APIs); characterization 135/135 green; vitest 481 files (1 skipped) / 3,686 tests, 0 failing.
- **Build:** the same 7 re-export warnings; 285 prerendered files, 152 sitemap URLs. Main entry 211,478 → **215,915 B**, downloaded up front 1,846,162 → **1,827,023 B**. Diagnosed with a module dump of the entry: no account code is in it; `ConfirmationModal` (6.9 kB) and the shared property types moved from the eagerly loaded `home-below-fold` manual chunk into the entry (Rollup places a manual chunk's unassigned dependencies by who imports them), and `home-below-fold` shrank more than the entry grew. Accepted: less is downloaded up front.
- **Smoke (59 routes):** 0 errors, identical to B5b.
- **Signed-in pass** (dev server + local backend on an in-memory DB, placeholder secrets), 20/20, 0 page errors: every tab, profile save, role switch, avatar dialog (Esc → discard confirmation), password validation, login history, statistics load and refresh, viewings, the `my-listings` alias. Notes: the script must accept cookies first (the cookie banner is a `role="dialog"` and owns Esc) and close the events announcement; 404s on `/agents/user/:id` and `PUT /agents/profile` come from the seed having no agent records (the old code sent the same requests).
- **Targeted E2E** (`auth-flow`, `responsive-layout`, `agency-detail`, `agent-profile`; Chromium and mobile): 105 passed, 30 skipped, 5 failed, all pre-existing: 3 Chromium `auth-flow` tests (same in P2 and B4) and the 2 `agent-profile` "edit button when not logged in" (same in B4 and B5b).

**B6 done (sub-batches B6a properties, B6b property-details, B6c search, B6d rental + villas, B6e seller), with the full E2E and the seller signed-in pass. Next: B7 (developments, map, listing-sources).**

**B7 done (B7a listing-sources, B7b map, B7c developments). Next: B8 (auth, billing, messaging, analytics, admin, promotions, cities, home), then B9.**

*B6a done:* `d85bd84ab` (characterization tests: list/seller/My Listings requests, the detail query's key and polling, sold/rented query, the realtime cache effects), `b50ae71ea` (refactor).
- `domain/`: typed listing record (`PropertyRecord`, no `any`; partial rows allowed, the role as the API's string), `propertyFromRecord` / `propertyToRecord` (the mappers), `propertyQuery` (list and My Listings query strings), `myListings` (chunk rules). `data/`: `propertyApi` (5 reads), `propertyKeys` (same shapes). `presentation/`: 5 hooks, `ExternalSourceBadge`.
- `src/shared/property/{typeAttributes,area,construction}` added to `PURE_SHARED` (pure, checked).
- Deleted (no importer): 6 dead hooks, 2 barrels, 7 unused API functions, the stale README.
- Intended: the list request no longer adds open-house/auction parameters; no caller passes those filters, so every request sent is unchanged.
- Validation: type-check 0; lint clean; boundaries OK (24 layered modules); vitest 483 files / 3,708 tests, 0 failing; build OK: entry 214,546 B, JS up front 1,825,654 B (both below B5c), 285 prerendered, 152 sitemap URLs, re-export warnings 3 unique (search ×2, seller ×1; fewer than before); smoke 59/59, 0 errors (`dashboard/developments` and `login` redirect signed-out visitors to search, and their text length varies run to run on the same build).
- **Found, recorded, not changed:** the two copies of the listing mapper differ: `services/apiService` reads `originalPrice`, `priceReducedAt` and the generated video; the feature's reads open-house and auction data. So seller, property-details and rental history keep calling `apiService` for their mutations in B6, and merging the mappers is a separate decision (B8 at the latest). `useProperty`/`useMyListings` retry rules read `error.response.status`, which the HTTP client never sets, so a 404 is retried 3 times and `isNotFound` is always false (pinned by a test).

*B6b done (property-details):* tests `fdb3939e8` (card), `b25e90cd1` (page), `6f17d4da7` (price history), `7a5aca22e` (floor-plan viewer), `06cb6f9b6` (highlighted card); refactor `84cc1a220` (layers), `b705ccfde` (card), `5aee36b39` (page), `53e343608` (price history), `8b7255776` (photo viewer), `7f6609432` (floor-plan viewer + mini map), `cb4716799` (highlighted card), `21335d210` (registration).
- Layers: `domain/` (card flags and prices, listing age, SEO, share text, rental status, price history, floor-plan notes, pan/zoom math, highlighted card, the area-insight and section-nav helpers), `data/` (air quality, area prices, surroundings, price history, `floorPlanNotesStorage`), `presentation/` (page in `pages/details/`, card in `card/`, `image-viewer/`, `floor-plan/`, `highlighted/`, `price-history/`). No file in the feature is over 170 lines (the giants were 1,492, 1,350, 1,014, 741, 507 and 372 lines).
- Shared within the feature: `card/openPropertyPage` and `card/useSaveHomeAction` (both cards), `floor-plan/useRafWriter` and `domain/panZoomMath` (floor-plan viewer and mini map; their view models differ, so they share the math and frame writer, not one engine).
- Registered in `MIGRATED`/`MODULES` (25 layered modules). New transitional legacy imports, each with a reason: `config/galleryImages`, `config/mapStyles`, `config/legacyCloudinary`, `utils/priceUtils`; `services/apiService` added to ESLint's list (mark rented/available, send to chat; B8). Tests moved to `tests/` (domain tests could not stay in `domain/`, which imports no packages).
- Deviation from the plan: `src/components/property/*` stays where it is (shared UI of property-details, seller, developments and listing-sources).
- **Correction:** ESLint only covers registered features, so the earlier "lint clean" checks on this folder linted nothing. Registering it found 9 errors, all fixed in `21335d210`: an `any` cast, a never-used prop, the `apiService` alias, and 6 tests in the wrong place.
- Intended changes (each in its commit): no stray "0" in the page header; the "Link copied" timer is cleared on unmount; the price history view is memoised; a saved floor-plan label's room type must be a real room type (was `in` the config object, so "toString" passed); dead code removed (`getPropertyUrl`, unused card props, `handleImageSelect`, an unused import, an unused `imageRef`, unused config fields, the inner highlighted card's `showToast`, `PriceIntervalsSection`'s `currentPrice`).
- Validation: type-check 0; `npm run lint` clean; boundaries OK; vitest 494 files (1 skipped) / 3,813 tests (1 skipped), 0 failing; build OK: entry 214,536 B, JS up front 1,825,644 B (both just below B6a), 285 prerendered, 152 sitemap URLs, the same 3 re-export warnings; smoke 59/59, 0 errors (text length differs from B6a only on home and `dashboard/developments`, which varies run to run).
- Not done here: the signed-in manual pass (owner/visitor, mark rented/available, photo and floor-plan viewers, card favourite/compare); it is folded into the full E2E and manual pass after B6e.

*B6c done (search):* tests `edacbd1b3` (page, state hook, results list, AI assistant), `e96f8519d` (universal search box); refactor `e0120f081` (layers), `4b6966d41` (`useSearchPage`), `b9e6a9f85` (`PropertyList`), `af5962138` (`AiSearch`), `bf47a8593` (`SearchPage`), `82bf8dd30` (universal search engine and box), `354b4c0bf` (registration).
- Layers: `domain/` (URL parsing, plain-data map areas replacing the 3 `serializeBounds` copies, results pipeline, country targets, saved-search draft, AI query → filters, rent hand-off, filter option tables, AI assistant helpers, ItemList JSON-LD, suggestion building), `data/` (feature matches, recent searches, remote places: Google Places then the geocoder), `presentation/` (`pages/SearchPage` 571 → 148 lines; `hooks/search-page/`, `hooks/property-list/`, `hooks/ai/`; `components/results/` + `filters/`, `ai/` (chat, swipe), `page/`, `universal/`). The giants (`useSearchPage` 1,069, `PropertyList` 1,402, `AiSearch` 971, `SearchPage` 571, `useUniversalSearch` 447, `UniversalSearchBox` 398) are split; the largest file now is `domain/places.ts` (245 lines, the gazetteer search, unchanged).
- Registered in `MIGRATED`/`MODULES` (26 layered modules). The domain follows the strict domain lint rule: type-only imports use `@/src/shared/types` (as in B6b); pure data moved to `src/shared` with re-export shims at the old paths (`utils/balkanLocations` → `src/shared/geo/balkanLocations`, `constants/countries` → `src/shared/geo/countries`, `utils/amenityMatch` → `src/shared/property/amenityMatch`); `getCountryCode` moved from seller to `src/shared/geo` (seller re-exports it). `src/shared/geo`, `src/shared/search`, `src/shared/illustrations/types` and `amenityMatch` are listed in `PURE_SHARED` (checked: no React, fetch or DOM); the data layer may use the Google Places client `src/shared/places`. New transitional legacy imports with reasons: `utils/bedroomFilter`, `utils/featureMatchRequest`, `services/geminiService`.
- Deleted: 4 files with no importer (`VirtualizedPropertyGrid`, `ListPanel`, `MobileFiltersModal`, `SearchInput`), the components barrel, the dead OSM autocomplete path.
- Intended changes (each in its commit): the realtime callbacks are stable (the socket subscribes once, not every render); the query-debounce and hint timers are cleared on unmount; the out-of-area place is derived, not mirrored through an effect; a stored area that is valid JSON but not an area reads as none (Leaflet threw on it later); the voice assistant's automatic listen uses the latest callbacks (it could send with an old conversation); the AI and rent hand-off filter objects use the shared `initialFilters` (strictly equal values, different key order); the unused `import L from 'leaflet'` of the country table is gone (it was tree-shaken already: leaflet is still not preloaded).
- Harness-only test edits (assertions unchanged unless stated): the `SearchPage` characterization mocks `react-i18next` to return the English fallback, so the AI dialog's name assertion reads `'AI Property Search'` instead of the key; the `useSearchPage` stub hook is a named function (rules-of-hooks); paths followed the moves.
- Validation: type-check 0; `npm run lint` clean; boundaries OK; vitest 504 files (1 skipped) / 3,933 tests (1 skipped), 0 failing; build OK: entry 214,539 B, JS up front 1,825,647 B (B6b 214,536 / 1,825,644), 285 prerendered, 152 sitemap URLs, re-export warnings 3 → 2 (the seller `getCountryCode` and search `useUniversalSearch` cycles are gone; `useListCollapse` from rental and villas remains, for B6d); smoke 59/59, 0 errors (search text identical; home and login text length varies run to run).
- Deviations: `utils/propertyUtils` (with `bedroomFilter`, `featureMatchRequest`) stays shared: any feature home creates a cycle (search ↔ saved, properties ↔ listing-events); it moves to `src/shared` in B9. `services/geminiService` and `services/osmService` stay direct transitional imports until B8/B9.
- Not done here: the signed-in manual pass (URL params, filters, map narrowing, AI search, save search); folded into the full E2E and manual pass after B6e.
- **Found, recorded, not changed:** the search filters are still not written back to the URL (read on mount only); search state still lives in `AppContext` (`searchPageState`, 7 outside writers, B8); root `types.ts` and `src/shared/types` define `Property`/`Filters` separately and have drifted (fields and order), to unify in B9.

*B6d done (rental + villas):* tests `ab0aa3e53` (search hooks, viewing and booking modals, rental history), `6b1f2feee` (`LuxuryVillaCard`), `9dc75c6b1` (`VillaFilters`), `79f6ba446` (`RentalTermsSection`), `74e56ebca` (`RentalFilters`), all green on the old code first; refactor `bea77b40b` (layers), `2917933ae` (shared listing search), `8fc44abff` (list-collapse rules to `src/shared/search`), `1c3374d61` (villa page), `c8f03aa68` (rental page), `718c973f0` (viewing modal), `9b086f93c` (booking modal), `6b3305f1d` (villa card), `8c95b426a` (villa filters), `24fe03345` (rental history), `865a72069` (rental terms), `8304d1459` (rental filters), `71a49e579` (registration), `48dccef73` (entry size).
- Shared with search: the duplicated rental/villa search code is one `listing-search/` core in search (filters, layout, location, map focus hand-over, drawn areas, loaded listings, save search with an injected namer) plus `listing-page/` hooks (pages of 20, filter shimmer, chrome fold, split panels), all exported from the search index. Both search hooks are compositions with the same return keys. The list requests are properties' `getSearchListings` (own module `data/searchListingsApi.ts`, so it stays out of the main entry) with the pages' own row mapper `listingFromSearchRow`.
- Layers: rental `domain/` (filters, filter options, viewing schedule, history, terms), `data/viewingApi`; villas `domain/` (search, card, booking, filter options), `presentation/flows/villaSearchTarget` (gazetteer → villas on the page → geocoder; it uses the search feature, so it is not a data file). Giants split: `VillaSearchPage` 1,332 → 197, `RentalSearchPage` 738 → 139, `ScheduleViewingModal` 736 → 90, `LuxuryVillaCard` 589 → 141, `VillaFilters` 477 → 35, `VillaBookingModal` 461 → 80, `RentalFilters` 304 → 32, `RentalHistorySection` 300 → 40, `RentalTermsSection` 267 → 92, plus both search hooks. The villa page's CSS-in-JSX is a CSS file imported by the page. The largest file now is the villa page (197 lines).
- Registered in `MIGRATED`/`MODULES` (28 layered modules). New transitional legacy import: `components/ui/liquid-glass-button` (moves to `src/shared/components` in B9). Rental history add/delete still go through `services/apiService` (properties has no copy; B8). `any` removed from both filter components (`onFilterChange(key, Filters[keyof Filters])`).
- Intended changes (each in its commit): the two list requests and the viewing availability request go through `apiRequest` (JSON content-type, credentials, 401 refresh; the rentals request can be aborted, nothing is set after unmount; error texts unchanged, read from `statusCode`); a failed villa save without a message shows the fallback text (it showed an empty toast); `toggleDrawing` no longer sets state inside a state updater; the rental next-page timer is cleared on unmount; the villa page styles stay loaded after leaving the page (villa-only selectors, nothing visible); `maxOccupants` 0 no longer prints a stray "0" in the rental terms.
- Harness-only test edits: fetch stubs send a JSON content-type (`rental-search`, `villa-search`, the two hook characterizations, the viewing modal); two `react-i18next` mocks keep the real exports (`villa-location-bar.render`, `HeroSection`), since the search index now reaches `propertyUtils` → i18n; the viewing modal test routes requests with a method to its mock; `villa-search-dropdown-stacking` reads the two files that now hold the header and the results bar; `villa-search-map` and the list-collapse test follow their files (path only); an unused `waitFor` import removed.
- Validation: type-check 0; `npm run lint` clean; boundaries OK; vitest 523 files (1 skipped) / 4,062 tests (1 skipped), 0 failing; build OK: entry 214,688 B, JS up front 1,825,797 B (B6c 214,539 / 1,825,647; the remaining +149 B were not traced further, within the B5c caps; a first build at +1.3 kB was traced to `getSearchListings` riding in the entry and fixed in `48dccef73`), 285 prerendered, 152 sitemap URLs, re-export warnings 2 → 0; smoke 59/59, 0 errors; `/villas` and `/en/rentals` load on desktop and phone with no page error (no backend: villas shows its error state with Try again, rentals its map).
- Not done here: the signed-in manual pass (filters, a viewing request, a villa booking); folded into the full E2E and manual pass after B6e.
- **Found, recorded, not changed:** `listingFromSearchRow` and `transformBackendProperty` read rows differently (merge is a separate decision); money formats use `de-DE` grouping regardless of the language (rental history, terms, move-in costs); `ScheduleViewingModal`/`viewingSchedule` hard-code `en-US` for dates and the 12-hour clock; `EventBannerItem` directions ignore the event venue; the rental and villa lists are effect-loaded state, not queries; rental history add/delete show nothing when they fail (errors swallowed, as before).

*B7c done (developments, targeted Tier B):*
- `dd11f7f73` layers (scripts/move-module.mjs, 569 files): `api` → `data`; `types`, `validation` and the pure `utils` (with `csvImport`) → `domain`; `hooks` and `components` → `presentation`; the `utils`/`validation` tests and fixtures → `tests`. Domain kept pure:
  - `nearbySuggestions` takes structural `NearbyPoi`/`AreaBounds` instead of importing the map feature;
  - `companyLabel` takes a structural translate type instead of i18next's `TFunction`;
  - `checkDevelopmentDetails(values, isValidPhone)`: the phone rule needs the country-code list (`constants/phoneCountryCodes`, not pure), so presentation's `validateDevelopmentDetails` supplies `validateFullPhone`;
  - `readSpreadsheet` (read-excel-file) moves next to its only user, `useCsvSheet`.
  
  The cycle `useLinkOptions` → `UnitTargetPicker` → `RegionInspector` is gone (`LinkOptions` lives in `useLinkOptions`). `useLocationPrice` uses `developmentKeys.locationPrice` (same key shape). Registered in `MIGRATED`/`MODULES` (legacy: `context/AppContext`, `types`, `config/mediaConfig`, `utils/balkanLocations`, `constants/phoneCountryCodes`). Lint fixes without behaviour change: the BOM and no-break space in the CSV regexes as escapes; unused names removed; `useCsvSheet`'s `table` and `UnitTargetPicker`'s `found` memoized; the unit-scope memo reads the two scene fields it uses. Path-only test edits: the outside tests that import moved files; `ImportUnitsDialog.test` → `tests/csvImport`; `developmentValidation.test` imports `validateDevelopmentDetails` from the presentation wrapper.
- `71f70da2e`: `usePolygonEditor` 451 → 31 (the reducer, history, snapping and issue rules → `domain/polygonEditor`); the pure parts of `usePanZoom` → `domain/panZoom` and of `useEditorViewport` → `domain/editorViewport`. The hooks re-export the domain, so the 34 importers and the existing hook tests are unchanged.
- `d4b74509b` characterization test for `FollowCard` (10), green on the old code; `5abc975ce` splits it 233 → 75 (`domain/followForm`, `follow/useFollowForm`, `follow/FollowPrefsForm`, `follow/NumRange`), new `tests/followForm.test.ts` (11).
- No intended behaviour change in B7c.
- Validation: type-check 0; `npm run lint` clean; boundaries OK (32 layered modules); developments 123 files / 703 tests before the FollowCard tests; full vitest 548 files (1 skipped) / 4,414 tests (1 skipped), 0 failing; build OK: entry 215,714 B, JS up front 1,826,099 B (B7b 215,717 / 1,826,102), 285 prerendered, 152 sitemap URLs, 0 re-export warnings; smoke 59/59, 0 errors (the public developments routes read 386/496 characters instead of 174/285 because the timed cookie banner was captured this run, as in B5a and B7a).
- Not run: a signed-in pass of the residence dashboard and explorer, and the targeted E2E (`residence-explorer`); folded into the full E2E after B8.
- Open items (recorded, not changed): 27 developments files are still 150–282 lines, cohesive (the gesture hooks `usePanZoom` 282 and `useEditorViewport` 220, `HotspotCanvas` 226, `useSceneSync` 201, `useExplorerUrlState` 173, …); `domain/types/index.ts` (927) and `data/developmentsApi.ts` (687) are long lists of types and endpoints, left whole; the `presentation/hooks/index.ts` barrel remains (internal only); `validateFullPhone` can become pure shared code once `constants/phoneCountryCodes` is split from its geo lookup (B9).

*B7b done (map):*
- No characterization tests were added first: the map already had 251 tests (terrain, POI, measurement, clustering, camera, climate), all kept; the moves are path-only for them.
- Refactor:
  - `0f65db19b` moves the app-wide helpers developments owned, used by map and others, to `src/shared` (this breaks the map ↔ developments cycle): `polygonGeometry` (+ test and fixtures) → `src/shared/geo`; `useEscapeLayer`/`isTopmostLayer` and `useSheetFocus` → `src/shared/hooks`; `ToggleSwitch` → `src/shared/components/ui`; `sheetDismiss` → `src/shared/interaction`. 22 importers repointed; the developments index no longer re-exports them. Path-only: the backend `hotspot-geometry` test's `CLIENT_DIR`.
  - `6bf00bb50` layers: pure utils, terrain, POI and measurement rules → `domain/` (new `mapLayers.ts`, `measureMath.ts`; `buildingsWithin` joins `buildingFootprints`); storage and requests → `data/` (+ `mapKeys.ts`: `terrainKeys` and `poiKeys` leave the shared `queryKeys.ts`, same shapes); components, hooks, DOM helpers, the three.js scene → `presentation/`; tests → `tests/`. `googleMapControlsProps.ts` breaks the `GoogleMapControls` ↔ `MobileMapControls` cycle. The 4 barrels are removed. Dead code deleted after a reference scan: `SnapchatMapOverlay`, `CadastreLayer`, `CinematicPropertyMap` + `useCinematicFlythrough`, `PropertyLocationMap`, `ShadowTimelapseControl`, `components/google-map/*`, `useMeasurement`, `useMapLayers`. `MeasurementTool` uses `measurementApiClient` (same `GET /measurements/:id`, `POST /measurements`). Path-only: `TerrainPanel.test` locale path.
  - `62a4961e2` registration in `MIGRATED`/`MODULES` (legacy: `types`, `constants`, `context/AppContext`, `config/mediaConfig`, `config/mapStyles`, `config/cadastreLayers` (transitional), `utils/currency`, `services/osmService`); the third-party requests move to `data/` (`cadastreApi`, `weatherApi`, `overpassApi`, `terrain/buildingTilesApi`, `mapServicesApi`) with their pure parsing in `domain/` (`cadastreParcel`, `weatherGrid`, `nearbyPois`, `compass`); new `tests/mapDomain.test.ts` (16); lint fixes.
- **Intended behaviour changes** (listed in `62a4961e2`; each was a stale closure or missing dependency found by lint): the fire layer switches to NASA FIRMS once the backend reports it available (it kept the first value before); the measuring tool no longer adds points in view mode; the Leaflet cadastre popup reads `fid` as the parcel id; `/map/available` goes through `apiRequest` (gains the 401 refresh; same request); callbacks built once read the current translation, language and `onMapMove` through refs.
- Validation: type-check 0; `npm run lint` clean; boundaries OK (31 layered modules); vitest 546 files (1 skipped) / 4,395 tests (1 skipped), 0 failing; backend `hotspot-geometry` 28 passed; build OK: entry 215,717 B, JS up front 1,826,102 B (B7a 215,871 / 1,826,539), 285 prerendered, 152 sitemap URLs, 0 re-export warnings, leaflet only in the lazy preload map; smoke 59/59, 0 errors.
- Not run: a signed-in browser pass of the map and the targeted E2E (`residence-explorer`, `responsive-layout`); they are folded into the full E2E after B7c. The Google Maps path cannot run locally (no key): only the Leaflet path is exercised by the smoke test.
- Open items (recorded, not changed): `useGoogleMap` (~2,190 lines) and `use3DMap` (~1,600) are still single hooks: there are no tests for them and Google Maps can't run here, so a split is left for when it can be checked; the weather and map-services hooks are effect-loaded state, not queries; nearby-place names are HTML-escaped twice (domain and marker), kept as before; `services/apiService` still has the now unused `saveMeasurement` and `getMeasurementById` (remove with `apiService` in B8).

*B7a done (listing-sources):*
- Tests first, each green on the old code: `d69e5bb98` (ingest progress socket 6, progress window 5, `useListingFeeds` 9, add-feed wizard 8, dock 5).
- Refactor:
  - `c2e33a6d6` layers: `api` → `data`; pure `utils` → `domain`; components, context, hooks and `feedTemplate` → `presentation`; types in `domain/listingSource.ts` and `domain/importDraft.ts` (the data files re-export them); `domain/ingestProgress.ts` holds the one copy of the processed-item rule (`RECENT_ITEMS_CAP = 100`) that the context and the window each had; `importReviewKeys` and `listingFeedKeys` move from the shared `queryKeys.ts` to `data/listingSourcesKeys.ts`, same shapes. The backend `feed-template` test and the outside `src/tests` listing-feed tests follow the move (path-only).
  - `3aa7ab9c1` **intended behaviour change:** one socket for the app. `socketService` binds `listing:ingestProgress` and offers `onListingIngestProgress(handler)` (returns the unsubscribe); the listing feeds use `useIngestProgressEvents` on top of it; `src/infrastructure/realtime/useSocket.ts` (the second, separate connection) is deleted. `useLatestRef` moves to `src/shared/hooks/`. Harness-only: the tests mock `socketService` instead of `useSocket`.
  - `00cc1b154` splits: `AddFeedWizard` 679 → 66 (`domain/feedDetection`, `useAddFeedWizard`, `components/addFeed/*`); `ListingIngestProgressModal` 523 → 96 (`domain/progressView`, `useDirectIngestProgress`, `components/progress/*`); `ListingIngestDock` 375 → 114 (`components/dock/*`); the progress context 412 → 116 (`context/ingest/*`, domain session rules); `useListingFeeds` 372 → 210 (`hooks/feeds/*`). New `tests/listingSourcesDomain.test.ts` (13).
  - `2310a8be7` registration in `MIGRATED`/`MODULES` (legacy: `config/mediaConfig`, `types`); two lint fixes.
- Validation: type-check 0; `npm run lint` clean; boundaries OK (30 layered modules); vitest 545 files (1 skipped) / 4,379 tests (1 skipped), 0 failing; backend `feed-template` 3 passed; build OK: entry 215,871 B, JS up front 1,826,539 B (B6e 214,782 / 1,825,764: the dock and provider were in the entry before too; `useLatestRef` now sits in the entry instead of a small chunk; accepted), 285 prerendered, 152 sitemap URLs, 0 re-export warnings; smoke 59/59.
- Signed-in pass (local backend, in-memory DB, placeholder secrets), all pass: alpha terms; detect from a pasted sample and save; "Sync now" sends `POST /preview` and opens the review; `confirm-import`; the dock shows the import; exactly 1 socket.io connection on the feeds page carrying 6 `listing:ingestProgress` frames; no page errors. No E2E spec covers listing feeds.
- Open items (recorded, not changed): in the sample preview, a path like `media.images[1]` indexes the parent object and shows nothing (pinned by a test); still 200–280 lines and cohesive: `MyListingFeeds` 280, `ListingFeedRow` 280, `ListingFeedForm` 237, `ListingPreviewModal` 208, `ListingSourcesAlphaTerms` 197; the dock card nests a button inside a button (existing).

*B6e done (seller):*
- Tests first, each green on the old code: `bfe1dc3a4` (`useListingForm`, 35, payload snapshot), `767353c99` (My Listings, 19), `5cbfdc2b2` (listing screen, 42), `71bf7e5fb` (main fields, 27), `0d80c3251` (map location picker, 30), `1ff7a66e0` (role selector, 25), `1a802a25b` (floor-plan photo placer, 19), `4cb1c04e9` (property features, 11), `054456d90` (location search requests and session, 9, beside the existing 17).
- Refactor:
  - `0d19296d0` layers; `ListingFormHelpers` split into `domain/listingForm` + `form/listingFormStyles` + `form/ListingFormControls`; dead `AdvertisementBanner`, `PropertyCalculator`, `AiAnalyzingAnimation` and the components barrel deleted.
  - `2294a498f` `useListingForm` 1,898 → 255-line composition of 12 hooks + 2 flows; domain `listingFromProperty`, `listingPayload`, `listingSubmitRules`, `listingImages`, `listingFieldUpdates`, `listingValidation`; `data/listingPromotionApi`; shared `Property` gains the 5 optional room counts.
  - `c6fa377f4` `MyListings` 650 → 91; `241a06c47` `GeminiDescriptionGenerator` 1,023 → 131; `5dc9c8839` `ListingFormFields` 690 → 66 (`listing-form-memo.test` scans the sections too: harness-only, same 35 fields).
  - `6113e80ff` `MapLocationPicker` 640 → 159 (`domain/mapPicker`, one geolocate hook for the button and the auto-detect); `d0393da78` `RoleSelector` 491 → 76 (`domain/roleAllowance`); `87ec16fdd` `FloorPlanPhotoPlacer` 479 → 77 (`domain/photoPlacer`); `d074ba8f5` `ListingPropertyFeatures` 352 → 66 (`domain/propertyFeatures`, table-driven selects); `782127ac6` `useLocationSearch` 332 → 150 (`domain/locationSuggestions`, `data/locationSuggestionsApi`).
  - `a1ef8603f` `listingDraftKeys` and `gameRewardKeys` move to `seller/data/sellerKeys.ts`, same shapes.
  - `c0301b79d` registration: `MIGRATED`/`MODULES`; `PURE_SHARED` + `src/shared/utils/floorplans`, `subscriptionHelpers`, `src/shared/constants/propertyTypes` (checked pure); `context/AlertContext` gets a transitional reason; seller-only `NumberInputWithSteppers`, `ListingCardSkeleton` and `liquid-glass-control` moved in (the shared-ui components of the same names differ and stay); unused-variable lint fixes; 3 tests moved to `seller/tests` (path-only; the `ListingActionBar` test's i18n mock is a seller copy, harness-only).
- No intended behaviour change in B6e.
- Validation: type-check 0; `npm run lint` clean; boundaries OK (29 layered modules); vitest 539 files (1 skipped) / 4,333 tests (1 skipped), 0 failing; build OK: entry 214,782 B, JS up front 1,825,764 B (B6d 214,688 / 1,825,797), 285 prerendered, 152 sitemap URLs, 0 re-export warnings, leaflet only in the lazy preload map; smoke 59/59, 0 errors (home and `dashboard/developments` text length vary run to run, as in B6a).
- Still over 150 lines in seller, cohesive and left as is: `MarketInsightsAnimation` (296), `ListingPreview` (235), `ListingSuccessCelebration` (221), `WhackAnIconAnimation` (214), `form/ListingFormControls` (211, six small controls); `useListingForm` (255) is the composition root.
- **Full E2E after B6** (local backend, in-memory DB seeded with products, dev admin, 8 agencies, mock properties and developments; placeholder secrets as env vars; Chromium + mobile, 260 tests): 180 passed, 68 skipped, 12 failed, **0 new**. Chromium 8: agent edit button, 3 auth-modal selectors, 2 id-obfuscation S12, new-listing prompt, residence explorer drawer: all in the B4 set (B4's 9th, the residence inquiry, passes now). Mobile 4: agent edit button, 2 id-obfuscation, new-listing prompt: B4's 4 (the flaky phone sheet passed this time).
- **Signed-in seller pass** (Playwright, seeded agency owner): sign-in; My Listings shows 20 cards; mark sold sends `PATCH /properties/:id/mark-sold`; delete sends `DELETE /properties/:id`; edit opens `/edit-listing/:id` filled from the listing, and Update Listing sends `PUT /properties/:id` with the new price, then returns to the account; the create page opens and a typed title is restored after a reload (draft); no page errors.
  - Renew shows the 24-hour countdown instead of the button: the seeded listings were renewed at seed time (correct, same rule as the server).
  - The seeded listings have no `images` (only a cover `imageUrl`), so the form refuses to save them ("Please upload at least one image"), as the old form did. The update was checked after giving one listing a photo entry in the in-memory test database. Creating a listing to the end needs an upload, and image storage is not configured locally: not run.

**Then:** B6–B9 per FRONTEND_MIGRATION_PLAN.md.

**Open items:**
- The global query `retry` (`src/app/config/queryClient.ts`) reads `error.response.status`, which the HTTP client never sets (it sets `statusCode`), so 401/403/404 are retried 3 times too. Pre-existing; a fix changes behaviour site-wide, so it is left for a separate change.
- `e2e/agency-detail.spec.ts` looks for `a[href*="/agencies/"]` cards and skips everything when there are none: the cards are buttons. Pre-existing; give the cards a `data-testid="agency-card"` or make them links.
- agencies files still over 150 lines (listed above); `AgentEditModal` (agents) is also over 150 lines.
- ~~Merging the two socket clients (B7).~~ Done in B7a.
- `services/apiService` still has `getMyData`, `getFavorites`, `getSavedSearches` (used by the session; they move with auth in B8, where `getMyData` can call the saved feature's loaders: today that would make a cycle through `properties`).
- `AgentInquiryModal` is 214 lines; split further if it grows.
- `PropertyInquiryModal` (and the agent one) lack `role="dialog"` and a label: an accessibility fix, outside the refactor (no behaviour change allowed in B4).
- `e2e/residence-explorer.spec.ts:156` is flaky under parallel load (pre-existing); consider `test.describe.configure({ mode: 'serial' })` or a time-independent gesture.
- `components/shared/PaymentWindow` is a transitional legacy import of agencies (moves to billing in B8).
- The `filterStore` mention in `CLAUDE.md` is stale (that file was unused and is deleted); fix it in B9.
- B5 records, unchanged on purpose: the Edit business form has no `aria-pressed` on the type buttons (Create has); the business directory loads two map libraries (Google Maps for the directory map, MapLibre for the detail page's map).
- B5c records, unchanged on purpose: the login history reports Edge as Chrome; the account nav shows the `subscription` tab to buyers, who are then redirected; `t('common.cancel')` in the account uses the wrong key form; the role-hint translation keys are unused (English defaults show); some error fallbacks are hard-coded English; the cookie banner (`role="dialog"`) takes Esc from every dialog until cookies are accepted; `ScheduleViewingModal` could later join open-houses' viewings.
- Validation rules:
  - never run vitest, jest or E2E at the same time (memory);
  - E2E uses placeholder secrets as env vars only.
