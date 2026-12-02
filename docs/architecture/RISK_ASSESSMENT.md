# Migration Risk Assessment — BalkanEstateAI

> Phase 1 deliverable.
> - **Levels:** Critical (money, auth, data loss or a security exposure in production) · High (a public outage of a core page or SEO) · Medium (a feature regression with a workaround) · Low (cosmetic or dev-only).
> - **Fields per risk:** Impact · Mitigation · Validation · Rollback.

## 0. Pre-existing risks (not caused by the migration, but they block a safe one)

| ID | Risk | Level | Impact | Mitigation | Validation | Rollback |
|---|---|---|---|---|---|---|
| P1 | Security findings S1–S5 ([audit B1](ARCHITECTURE_AUDIT.md#b1-security-findings--criticalhigh-v-unless-marked)) | Critical | NoSQL injection through request bodies; personal data in agent requests readable by any user; free Pro on staging; Paysera confirmations possibly rejected | Separate hotfix batch before Phase 2 ([plan](MIGRATION_PLAN.md#phase-15--security-hotfix-batch-proposed)) | Supertest through the real `app` middleware order; manual Paysera sandbox callback | Revert the single PR per fix |
| P2 | No tests in CI; root `tsc` red | High | Regressions during the migration go unnoticed | Phase 2 prerequisite: scoped `tsconfig`, `type-check` script, and vitest + jest in CI. Baseline the 2 known vitest failures and require "no new failures" | CI run on the pilot PR | Revert the CI change |
| P3 | Backend tests need `fastdl.mongodb.org`, or they hang | Medium | Local and cloud runs can't execute the backend suite | Host now allowed in this environment; for CI, cache the mongod binary (`MONGOMS_DOWNLOAD_DIR`) | Jest run in CI | — |
| P4 | Billing and subscription limits have little *working* test coverage | High | The 5 listing-limit and renewal suites call removed APIs; 16 payment-routing tests and 2 payment integration suites are stale or broken | Before Phase 4 billing work, rewrite these against the current services and fix harness bug H1 | Green billing suites in CI | — |
| P5 | `AgencyDetailPage` has no running E2E coverage | High | All 15 `agency-detail.spec.ts` tests always skip (cards have no link or test id) | Give agency cards a real link (`paths.agencyOf`) or a `data-testid` before splitting the page in Phase 3 | The spec runs against seeded agencies | — |

### Cloudflare Functions import app files — **High**
- **Impact:** link previews and SEO pages break at deploy. `functions/_og-utils.ts` imports `config/mediaConfig`, `config/legacyCloudinary`, `src/features/market-pages/utils/{marketRoutes,marketPageText}` and `backend/src/config/mediaVariants`. Neither Vite nor CI bundles `functions/`; Cloudflare does that during `wrangler pages deploy`.
- **Mitigation:** keep shims at these exact paths until `functions/` imports from `contracts/` (Phase 5). Add a CI step that bundles the functions (`wrangler pages functions build`, no deploy) in Phase 2.
- **Validation:** functions bundle step plus the 9 vitest files that import `@/functions/...`.
- **Rollback:** Cloudflare instant rollback.

### Hidden model-registration order — **Medium**
- **Impact:** `MissingSchemaError` at runtime when a service `populate()`s a model it never imports (seen in `market-pages-api.test.ts` with `User`). It works today only because of the import order in `server.ts`.
- **Mitigation:** a `models/index.ts` imported once at startup and in the test setup before any module moves (Phase 4, batch 1).
- **Validation:** each module's tests run alone (`jest <file>`), not only in the full suite.
- **Rollback:** revert.

## 1. Domain risks

### Authentication and authorization — **Critical**
- **Impact:** login loops, token refresh broken, users locked out or given too much access. `AppContext` holds the session bootstrap (`apiGetMyData` ×4) and the redirect after login. Three HTTP stacks each handle 401 differently.
- **Mitigation:**
  - Migrate auth **after** the pilot and after saved items.
  - Keep the `useAppContext()` facade while the internals move to `features/auth`.
  - Make `httpClient` the only client before touching session code.
  - No change to cookie name, path (`/api/auth`), `sameSite`, or token lifetimes.
- **Validation:** `e2e/auth-flow.spec.ts` (7 tests); backend `security-*` tests; manual checks of the refresh after 1h expiry, logout everywhere, and OAuth (Google, Apple).
- **Rollback:** feature batches are single PRs; the facade lets a revert restore the old provider.

### Agency-level permissions — **Critical**
- **Impact:** agents seeing other agencies' leads; owners losing control. The logic is spread over `middleware/agencyDashboardAuth.ts`, inline checks in `agencyController` (83 queries) and the two join-by-code flows.
- **Mitigation:**
  - Before moving code, write a **permission matrix test** for agencies, modelled on `__tests__/developments` (owner, admin, agent, outsider × each endpoint).
  - Merge the duplicate join-by-code flows only after both are covered.
  - Add transactions to membership changes.
- **Validation:** matrix tests; `e2e/agency-detail.spec.ts` (15 tests).
- **Rollback:** revert the PR; no schema change involved.

### Payment processing — **Critical**
- **Impact:** charges without entitlements, double entitlements, lost webhooks. Providers: Paysera, Google Play and App Store webhooks (no transactions today); `subscriptionPaymentService` (has transactions); dead Stripe code.
- **Mitigation:**
  - Billing migrates in Phase 4, **late**, after transaction and idempotency tests exist.
  - Webhook URLs and response codes are frozen.
  - Dead Stripe code is removed only after checking there are no routes, no env usage and no client references.
- **Validation:** `test:payments*` suites; provider sandbox callbacks; reconciliation worker report before and after.
- **Rollback:** revert; reprocess webhooks through the providers' retry or the reconciliation worker.

### Subscription management — **Critical**
- **Impact:** wrong listing limits, expiry not applied or applied twice. Expiry runs in **three** places: `cron/index.ts`, `workers/subscriptionExpirationWorker.ts` and `trialManagementJob`. Listing counters and carryover have tests that never run (`backend/src/tests/*`).
- **Mitigation:**
  - First, make the 4 `src/tests` suites run (move them or fix `testMatch`).
  - Before Phase 4, document which job owns which transition.
  - Add a lock before running more than one instance.
- **Validation:** counter and carryover tests; staging run of the expiry jobs on a copy of the data.
- **Rollback:** revert; the jobs are idempotent per run **[A]: verify**.

### MongoDB models and collection names — **High**
- **Impact:** data that seems to vanish if a model name changes (no explicit `collection` is set anywhere).
- **Mitigation:**
  - Rule B6: model names never change.
  - Model files move last, through re-export shims.
  - Phases 2–5 make no schema or index changes. A schema change is a separate, approved migration with a script in `backend/src/migrations`.
- **Validation:** a startup check comparing `mongoose.modelNames()` before and after (snapshot test).
- **Rollback:** revert.

### Public property URLs, SEO, sitemaps and social link previews — **High**
- **Impact:** lost rankings, broken shares. URLs are built by `src/app/router/paths.ts`, prerendered by `scripts/prerender.mjs` (26 pages × 10 languages, 152 sitemap URLs), rendered for bots by `functions/*` and the Express OG middleware, and served by `sitemapRoutes`.
- **Mitigation:**
  - URL and response shapes are frozen (rules §3).
  - `paths.ts` builder names are kept.
  - Contract tests on every endpoint `functions/` reads (properties, articles, agents, agencies, businesses, developments, market pages, sitemap).
- **Validation:**
  - Snapshot of `dist/sitemap.xml` and every prerendered `index.html` (head section) before and after each batch.
  - `e2e/navigation.spec.ts`.
  - Fetch the `functions` previews locally with `wrangler pages dev dist` (wrangler is already a dependency) against a local API.
- **Rollback:** Cloudflare Pages instant rollback to the previous deployment, plus a git revert.

### Localization (10 languages) — **Medium**
- **Impact:** missing strings and wrong language routes. `LanguageGate`, `activateLanguage`, namespaces and the `i18n-<lang>` chunks are involved.
- **Mitigation:**
  - Moving a component doesn't change its namespace or keys.
  - New text goes into all 10 locales (CLAUDE.md).
  - A check script compares the key sets across locales.
- **Validation:** an existing test in `src/tests` if present **[A]**; a prerender diff for all languages.
- **Rollback:** revert.

### Maps: MapLibre, Leaflet, Google Maps — **High**
- **Impact:** blank maps on search, the most-used page. `features/map` is 231 files; `useGoogleMap.ts` is 2,254 LOC and `use3DMap.ts` 1,789; it imports developments both ways; three map libraries are in separate chunks.
- **Mitigation:**
  - Map migrates late in Phase 3.
  - Split hooks along real seams with their 45 existing tests.
  - Keep the chunk names in `vite.config.ts manualChunks`.
- **Validation:** map tests; `e2e/responsive-layout`, `list-collapse` and `zoom-layout`; manual check of the three providers with and without `VITE_GOOGLE_MAPS_KEY`.
- **Rollback:** revert.

### Three.js, 3D, interactive residences, virtual tours (Z360), floor plans — **High**
- **Impact:** broken explorer, scene editor and tours on the highest-effort feature (579 files, 126 + 55 tests).
- **Mitigation:**
  - `developments` already follows the target layout most closely, so treat its migration as **moves only**: the `utils` and `validation` folders become `domain`, with no rewrites.
  - Fix the 3-file runtime cycle in `scene/editor` first.
  - Floor plans and Z360 stay inside residences and properties.
- **Validation:** 181 existing tests; `e2e/residence-explorer.spec.ts` (12 tests).
- **Rollback:** revert.

### External XML/JSON feeds — **Medium**
- **Impact:** imports stop or duplicate listings. The adapters, resume queue and in-memory job stores are covered by 19 backend tests.
- **Mitigation:** module move only, with no adapter logic changes. Keep `FeedImportQueueItem` semantics. Fix the ingest-progress broadcast (S8) as part of the move.
- **Validation:** `__tests__/listing-feeds/*`; a staging run of one feed.
- **Rollback:** revert; the resume queue picks up interrupted runs.

### Cloudflare R2 and media — **Medium**
- **Impact:** broken images or orphaned uploads. Used by `services/mediaService.ts` (24 importers) and the `MediaAsset` index; the frontend uses `config/mediaConfig.ts` (111 importers).
- **Mitigation:** move `mediaConfig` to `src/infrastructure/media` with a shim; no change to variant names or key layout (`docs/MEDIA_STORAGE.md`).
- **Validation:** existing media and R2 tests; upload in staging.
- **Rollback:** revert.

### Socket.IO events — **Medium**
- **Impact:** chat and live property updates stop. There are two frontend clients, and event names are spread across files.
- **Mitigation:** one typed event map; names and payloads are frozen; merge the clients behind a provider.
- **Validation:** a new socket integration test (socket.io-client against the test server) for `join-conversation` and `new-message`.
- **Rollback:** revert.

### PWA and service workers — **Medium**
- **Impact:** a stale shell for users who installed the app, or chunk errors after deploy. `registerType: 'prompt'`, precache of 250 entries; `index.tsx` has stale-chunk recovery.
- **Mitigation:** don't rename the PWA plugin config or `public/sw-*.js`; moving files changes chunk hashes only (normal).
- **Validation:** `npm run preview`, then install, deploy a new build, and confirm the update prompt appears.
- **Rollback:** Cloudflare rollback.

### Docker builds — **Medium**
- **Impact:** the self-hosted image doesn't build. The root `Dockerfile` copies the whole repo and runs `npm run build`; `backend/Dockerfile` builds `tsc`; Phase 4 adds new backend folders (covered by `tsc`).
- **Mitigation:** each Phase 4 batch runs `docker build -f backend/Dockerfile .` in CI (Docker isn't available in this cloud session).
- **Validation:** CI job.
- **Rollback:** revert.

### CI/CD pipelines — **Medium**
- **Impact:** a deploy that ships untested code, or a red pipeline that hides real failures. `deploy.yml` deploys every push to `main` without tests.
- **Mitigation:** Phase 2 adds test jobs. Optionally gate `deploy.yml` on them (needs approval: it changes deploy behaviour).
- **Validation:** a PR run.
- **Rollback:** revert the workflow.

## 2. Process risks

| Risk | Level | Mitigation |
|---|---|---|
| Big-bang moves cause merge conflicts with ongoing feature work (the repo merges several branches a day) | High | Batches of at most ~40 files per PR; shims; move-only commits kept apart from logic changes; schedule large moves at quiet times |
| Line-count-driven splitting adds abstraction without value | Medium | Split only along real seams; reviewers reject "wrapper" layers with one caller |
| Shims pile up and are never removed | Medium | `MIGRATION_PROGRESS.md` tracks each shim with its importer count; Phase 6 removes them all |
| Dead-code removal breaks a dynamic import or a string path | Medium | Before removal: grep for the bare filename and the export names, check `routePreload.ts`, check `lazy()` strings, run the full build and the tests |
