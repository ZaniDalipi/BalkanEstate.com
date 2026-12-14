# Migration Progress — BalkanEstateAI

> Update this file in every migration PR: the phase status, the batch row, shims, and baseline numbers.

## Phases

| Phase | Name | Status | Started | Completed | Notes |
|---|---|---|---|---|---|---|
| 1 | Repository audit & architecture plan | Done | 2026-12-01 | 2026-12-01 | Docs commit `1aac624` (pushed to `refactor/modular-architecture`) |
| 1.5 | Security hotfix batch *(proposed, outside the six phases)* | Proposed | — | — | Needs separate approval ([plan](MIGRATION_PLAN.md#phase-15--security-hotfix-batch-proposed)) |
| 2 | Pilot feature implementation (Blog & News) | **Done: in review** | 2026-12-02 | 2026-12-02 | [PILOT_IMPLEMENTATION.md](PILOT_IMPLEMENTATION.md). Local commits only. The planned CI and test-harness gates are not done (out of the authorised pilot scope): see D7, D9 |
| 3 | Frontend modularization | **In progress** (B1–B4 and B5a done) | 2026-12-02 | — | [FRONTEND_MIGRATION_PLAN.md](FRONTEND_MIGRATION_PLAN.md), ledger [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md). Local commits only; nothing pushed |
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

## Phase 3 — current state (resume here)

**Merge of main (2026-12-13).** `origin/main` (80 commits) merged into this branch with a merge commit (no rebase). Main's edits to files this branch had moved or split were ported by hand; main's new files were moved into the layers:
- listing-events: `nearby/` → `domain/nearbyRules` (+ `NearbyEventListing`), `presentation/nearby/`, `NearbyEventDialog.lazy.ts`; `eventFeedApi` and auctions' `auctionApi` return raw rows, the hooks map them with `transformBackendProperty`; new keys in `data/listingEventKeys` (same shapes as main); `visitorLocationApi` keeps its same-origin `fetch` (commented exemption).
- developments: `refreshResidenceViews` → `presentation/hooks` (index export), `inventoryLayout`/`nameTags`/`unitStoreys` in `domain/`; auctions `api/` → `data/`, `hooks/` → `presentation/hooks/`; legal `PrivacyLocationSection` → `presentation/components/`; seller `listingEventControls`/`listingTimes` in `domain/`.
- New public exports: listing-events `EventIcon`, `formatEventMoment`, `listingEventKeys`; auctions `ManageAuction`; open-houses `ClockTimeField`; business-directory `useVisitorLocation`; developments `refreshResidenceViews`, `formatPrice`.
- Loan maths moved to `src/shared/finance/loanMath` (financing re-exports it) so calculators' domain stays feature-free; `src/shared/finance` and `src/shared/utils/clockTime` added to `PURE_SHARED`. `financing` (main's new feature, already layered) registered in `MIGRATED`/`MODULES`.
- Main's intended behaviour changes carried over: the mortgage calculator is replaced by financing (old calculator, its tests and snapshots removed); rent-vs-buy and viewing slots use the shared loan maths / clock-time functions; article image upload goes to `site-content` via `uploadMedia` (contract test updated); time fields are 24-hour `ClockTimeInput`s (the luxury-villa characterization test now expects the check-in time in `listingData`); the privacy page has the location section (snapshot updated).
- Lint fixes in main's code: a literal BOM and non-breaking spaces written as `\uFEFF`/`\u00A0` escapes (same strings).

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
- Validation: type-check 0; `npm run lint` clean; boundaries OK; vitest 495 files (1 skipped) / 3,813 tests (1 skipped), 0 failing; build OK: entry 214,536 B, JS up front 1,825,644 B (both just below B6a), 285 prerendered, 152 sitemap URLs, the same 3 re-export warnings; smoke 59/59, 0 errors (text length differs from B6a only on home and `dashboard/developments`, which varies run to run).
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
