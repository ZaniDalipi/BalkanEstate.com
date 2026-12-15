# Baseline Validation — BalkanEstateAI

> Phase 1 deliverable. Recorded 2026-12-01 on `refactor/modular-architecture` (= `main` @ `d49e94b`), in a Linux cloud container (Node 22).
> Nothing ran against production databases or services. There are no `.env` files in the repo, so the API base defaulted to `localhost:5001`. The local backend used an in-memory MongoDB and **placeholder** JWT secrets passed as process environment variables (no files written).
> Every number below is a **pre-existing** state. During Phases 2–6 a batch passes when it introduces **no new failures** relative to this table.

## 1. Summary

| # | Check | Command | Result |
|---|---|---|---|
| 1 | Frontend type-check | `npx tsc --noEmit -p tsconfig.json` | ❌ exit 2: **6,549 errors**, of which **6,484 are in `backend/**`** (root `include` has no exclude) and **65 are in frontend files** |
| 2 | Backend type-check | `npx tsc --noEmit -p backend/tsconfig.json` | ✅ exit 0, 0 errors |
| 3 | Frontend lint | — | ⚪ Not configured (no ESLint or Prettier, no `lint` script) |
| 4 | Backend lint | — | ⚪ Not configured |
| 5 | Frontend unit tests | `npx vitest run` | ❌ exit 1: **416/419 files pass** (2 failed, 1 skipped); **3,115/3,118 tests pass** (2 failed, 1 skipped); 166 s |
| 6 | Backend tests | `cd backend && npx jest --detectOpenHandles --forceExit --testPathIgnorePatterns=large-dataset-performance` | ❌ exit 1: **161/169 suites pass**; **1,651/1,731 tests pass** (80 failed); 709 s |
| 6b | Backend performance test | `npx jest src/__tests__/large-dataset-performance.test.ts --forceExit` (run alone) | ❌ exit 1 in 247 s: **24/48 pass**. The 24 failures return 0 rows instead of 20, not timeouts: harness bug H1 (§2.3). Running it alongside another jest run got it killed for lack of memory (exit 137) |
| 6c | Backend `src/tests/*.test.ts` (4 files) | `npx jest --testMatch '**/src/tests/**/*.test.ts' --forceExit` | ❌ **4/4 suites fail to compile** (0 tests run): they call APIs that no longer exist (`getMaxAllowedListings`, `applyAnnualReset`, `getEffectiveListingLimit`, `../app`, `../utils/auth`). The subscription-counter and listing-limit logic is effectively **untested** |
| 7 | Frontend production build | `npm run build` | ✅ exit 0: Vite 32 s; prerender **285 files for 26 pages × 10 languages; sitemap 152 URLs**; PWA precache 250 entries (7.8 MB) |
| 8 | Backend production build | `cd backend && npm run build` | ✅ exit 0 |
| 9a | E2E Chromium, empty DB | `npx playwright test --project=chromium --reporter=list --trace off` (local backend :5001, in-memory DB, placeholder JWT secrets, **no** `ENCRYPTION_KEY`) | ❌ **86 passed, 6 failed, 36 skipped** (128), 5.6 min |
| 9b | E2E Chromium, seeded DB | Same, plus placeholder `ENCRYPTION_KEY`; DB seeded with `seedProducts`, `seedDevAdmin`, `seedAgencies` (8), `seedMockProperties` (800) | ❌ **88 passed, 7 failed, 33 skipped**, 5.4 min |
| 9c | E2E residence + agency specs, after `seedDevelopments` | `npx playwright test e2e/residence-explorer.spec.ts e2e/agency-detail.spec.ts --project=chromium` | ❌ **2 passed, 2 failed, 23 skipped**. The residence explorer now runs; agency detail still skips all 15 (§2.4) |
| 9d | E2E mobile (Pixel 5), seeded DB | `npx playwright test --project=mobile-chrome --reporter=list --trace off` | ❌ **89 passed, 4 failed, 35 skipped**, 5.9 min |
| 10 | Docker compose (dev) | `docker compose config -q` | ❌ without secrets (`JWT_SECRET`, `JWT_REFRESH_SECRET` required); ✅ with placeholder values: structure is valid. Warning: obsolete `version` attribute |
| 11 | Docker compose (prod) | `docker compose -f docker-compose.prod.yml config -q` | ⚪ Blocked: needs `.env.production` (not in the repo; not created). Warning: obsolete `version` |
| 12 | Docker image builds | — | ⚪ Blocked: no Docker daemon in this container |
| 13 | Cloudflare Pages Functions type-check | `npx tsc --noEmit --skipLibCheck --module es2022 --moduleResolution bundler --target es2022 --lib es2022,dom <24 files in functions/>` | ✅ effectively clean: 3 errors, all `import.meta.env` typing in imported frontend files (`config/mediaConfig.ts:56,59`, `src/shared/api/config.ts:11`), guarded at runtime by `?.`. 9 files in `src/tests` import `@/functions/...` and run in vitest |
| 14 | CI status on GitHub | `gh api repos/…/actions/runs` (read-only) | ❌ **CI fails on every push to `main`** at "Lint & Type Check → Type check frontend". Build Frontend, Build Backend and Bundle Size are **skipped**. Deploy succeeds independently |
| 15 | Mermaid diagrams in these docs | Rendered with Mermaid 11.4.1 in headless Chromium (scratch script) | ✅ **8/8 render**, 0 errors |
| 16 | Runtime security probes | See §2.6 | S1 and S4 **reproduced** |

**Environment change made during the audit (approved by you):** `fastdl.mongodb.org` was added to the "Development" cloud environment's allowed hosts. Without it, `mongodb-memory-server` can't download `mongod`, and every DB-backed backend test hangs or fails.

**Local run requirements discovered:** the API needs `ENCRYPTION_KEY` (≥32 chars) for encrypted and hashed fields. The seed scripts read **`MONGO_URI`**, while the server reads **`MONGODB_URI`**. `seedDevAdmin` needs `DEV_ADMIN_EMAIL`/`DEV_ADMIN_PASSWORD`. All values used here were throwaway placeholders passed as process environment variables; no files were written.

## 2. Details

### 2.1 Frontend type errors (65, pre-existing)
Grouped by file (from `tsc` output):

| File(s) | Errors | Kind |
|---|---|---|
| `src/shared/query/hooks/useProducts.ts` | 9 | `Product` type is missing `listingsLimit`, `teamMembersLimit`, `promotionCoupons`: types and API have drifted apart |
| `components/AgencyDetailPage.tsx` | 6 | Response type drift (`subscription`, `logoPublicId`), wrong number of arguments |
| `src/tests/area-attributes-full-chain.test.ts` | 6 | Test factory types |
| `src/features/search/components/AiSearch.tsx` | 6 | Conflicting `SpeechRecognition` declarations (`src/types/speech-recognition.d.ts` vs `lib.dom`) |
| `src/features/business-directory/components/BusinessDirectoryPage.tsx` | 5 | framer-motion `Variants` typing |
| `src/features/notifications/hooks/usePushNotifications.ts` | 4 | `ServiceWorkerRegistration` vs Promise |
| `src/features/seller/*` (RoleSelector, useListingForm, useLocationSearch) | 6 | Drift, i18n `t` overloads |
| `src/features/credentials/components/CredentialsSection.tsx` | 3 | |
| `src/features/agency-dashboard/*`, `admin/*`, `agents/*` | 8 | Drift |
| Other (single errors) | 12 | `components/shared/{AgencyCreationModal,AgencyManagementSection,UserListingsSuggestions,upgrade-plan-card/useUpgradeOptions}`, `src/data/repositories/AgencyRepository.ts`, `src/shared/hooks/useSocket.ts`, `src/components/ui/animated-cards-stack.tsx`, `features/{pricing,map,listing-sources,property-details}`, `src/tests/inFeedAds.test.tsx` |

The 6,484 errors in `backend/**` are jest globals (`describe`, `it`, `expect`: TS2304/TS2593) in backend tests that the root config should not include. The backend's own `tsc` passes.

**CI impact [V]:** `.github/workflows/ci.yml` runs `npm run type-check || npx tsc --noEmit`. The script doesn't exist and the fallback fails. Confirmed in GitHub Actions: every recent `CI` run on `main` ends `failure` at "Type check frontend", and the build jobs are skipped. Production deploys through the separate `Deploy` workflow, which doesn't depend on CI, so **nothing currently stops a broken build from shipping**.

### 2.2 Vitest failures (2 files, pre-existing, test setup)
| File | Cause |
|---|---|
| `src/tests/listing-form-area-fields.render.test.tsx` | `vi.mock('react-i18next')` doesn't export `initReactI18next`, so the whole file fails to load |
| `src/tests/pricing-empty-state.test.tsx` (2 tests) | `PricingPage` now renders `ResidencePricingSection`, which uses `useQuery`; the test has no `QueryClientProvider` |

Both are test-harness gaps, not product bugs **[A]: based on the error messages**.

### 2.3 Backend failures (8 suites, 80 tests, pre-existing): triaged
Each suite was checked by reading the test against the current code, and re-running it alone where needed. **None of the 8 shows a product bug**; all are stale tests or harness problems. Two harness problems reveal fragility the migration has to respect.

| Suite | Failed | Root cause (verified) | Class |
|---|---|---|---|
| `__tests__/storage-access-policy.test.ts` | 22 | **H1:** `__tests__/setup.ts:39` `afterEach` deletes every collection, but this file creates its users once in `beforeAll` (:49). From the second test on, `protect` returns 401 "user not found" (`middleware/auth.ts:81`) | Harness (H1) |
| `__tests__/large-dataset-performance.test.ts` | 24 of 48 | Same H1 pattern: data seeded in `beforeAll` is wiped, so queries return 0 rows ("Expected 20, Received 0") | Harness (H1) |
| `__tests__/payment-services.test.ts` | 16 | Test expects provider `web`; `services/paymentProviderFactory.ts:83-90` now deliberately returns `paysera` for every country | Stale test |
| `__tests__/security-cookie-flow.test.ts` | 2 | Expects the refresh token in the signup response body; the controller deliberately stopped returning it ("httpOnly cookie only - never exposed in response body", `authController.ts:378,567,1699,1918`). The body *fallback* on refresh still exists (`utils/cookieUtils.ts:48`) | Stale test |
| `__tests__/market-pages-api.test.ts` | 4 | **H2:** `MissingSchemaError: Schema hasn't been registered for model "User"`. The market-page service populates `User` without importing it; it works in the server only because other modules register `User` first | Harness (H2), with a real fragility |
| `__tests__/payment-integration.test.ts`, `payments.test.ts` | suites | The test calls `mongoose.connect` while `setup.ts` already connected (`openUri()` on an active connection) | Harness |
| `__tests__/propertyImageUpload.test.ts` | suite | `sharp_1.default.cache is not a function`: the sharp mock is incomplete | Harness |
| `__tests__/renewalBugTest.spec.ts` + all 4 `src/tests/*.test.ts` | suites | Call removed APIs (`getMaxAllowedListings`, `applyAnnualReset`, `getEffectiveListingLimit`, `../app`) | Stale tests |

**Consequences for the migration**
- The billing and subscription paths (Critical risk) have **less real test coverage than the file count suggests**: 16 payment-routing tests, both payment integration suites and all 5 listing-limit and renewal suites test nothing today.
- **H2** means moving or splitting backend files can change model-registration order and break `populate()` at runtime. Phase 4 needs an explicit "register all models" step at startup (and in the test setup).
- **H1** is a one-line harness decision (per-file cleanup instead of global `afterEach`) that would revive 46 tests.

### 2.4 E2E failures and skips (pre-existing)
| Test | Chromium | Mobile | Cause |
|---|---|---|---|
| `e2e/id-obfuscation.spec.ts:243` "no raw ObjectIds in any /api/ response body" | ✘ | ✘ | **Real defect (S12):** `GET /api/cities/featured` returns raw `_id`s (`.lean()` bypasses the global `toJSON` obfuscation) |
| `e2e/id-obfuscation.spec.ts:93` "property list response should not contain raw MongoDB ObjectIds" | ✘ (seeded only) | ✘ | **Real defect (S12):** the property list API returns raw ids. Only visible once the DB has listings. `GET /api/agencies` also returns raw `_id`s |
| `e2e/agent-profile.spec.ts:56`, `e2e/navigation.spec.ts:130` | ✘ | ✘ | `page.evaluate` reads `localStorage` before navigating (`SecurityError: Access is denied`): test setup |
| `e2e/auth-flow.spec.ts:70, 94, 116` | ✘ | ✓ | Pass on mobile, fail on desktop (also with `ENCRYPTION_KEY` set): desktop-layout selectors are stale, not broken auth |
| `e2e/residence-explorer.spec.ts:42, 94` | ✘ (after `seedDevelopments`) | — | Timeouts waiting for the "Available" unit buttons and the "View apartment" tooltip button. **Unclassified:** stale selector or real UI regression; needs a look in Phase 2 |

**Skips**
- `agency-detail.spec.ts` (15 tests) **always skips**, even with 8 seeded agencies. The test looks for `[data-testid="agency-card"], a[href*="/agencies/"]`, but `components/AgenciesListPage.tsx:207` makes cards clickable with `onClick={() => handleViewAgency(agency)}` (no link, no test id). The suite looks green but has **never exercised `AgencyDetailPage`**, the highest-risk page in the migration. (The cards also aren't real links, which matters for accessibility and SEO.)
- `residence-explorer.spec.ts` owner tests need `E2E_DEV_EMAIL`/`E2E_DEV_PASSWORD`; some are desktop-only or mobile-only by design.
- `id-obfuscation.spec.ts` preflight skips when no API is reachable.

### 2.5 Build warnings
- Vite: "Some chunks are larger than 500 kB". The largest are `i18n-el` 998 kB, `i18n-mk` 961 kB, `i18n-bg` 951 kB, `i18n-sr` 858 kB, `promo-slots` 668 kB, `index.css` 655 kB. These are expected for per-language bundles; a later performance concern, not a migration concern.
- Backend Mongoose: `Duplicate schema index on {"agents":1}` (`index: true` plus `schema.index()`).

### 2.6 Runtime security probes (local server only)
| Finding | Probe | Result |
|---|---|---|
| **S1** NoSQL body sanitizing | Scratch script (outside the repo) wiring the real `applySecurityMiddleware` then `express.json()` exactly as `server.ts` does, then POSTing `{"email":{"$gt":""}}` | **Reproduced.** In `server.ts` order the route receives `{"email":{"$gt":""}}` unchanged; with the parser first, the same `mongoSanitization` turns it into `{"_gt":""}` |
| **S4** Paysera callback | `POST /api/payments/paysera/webhook` with no CSRF cookie | **Reproduced:** `403 {"message":"CSRF validation failed","code":"CSRF_TOKEN_MISSING"}`. A `GET` to the same path returns the SPA HTML with status 200, so the handler is unreachable by either method, unless something in front of the API adds the cookie (not visible in the repo) |
| Unknown `/api` GET paths | Same GET probe | Return the SPA's `index.html` with **200** instead of a JSON 404 when the server also serves `dist/` (combined Docker image) |

## 3. Snapshots to compare against in later phases
- `dist/sitemap.xml` (152 URLs) and the 285 prerendered `dist/{lang}/**/index.html` files. Regenerate with `npm run build` on this commit to diff.
- The test totals above.

## 4. Existing problems vs regressions to watch for
| Area | Existing problem (do not attribute to the migration) | Watch for regressions in |
|---|---|---|
| Types | 65 frontend errors; root `tsc` scope bug | Any increase above 65 |
| Unit tests | 2 vitest files; 8 jest suites (+ 4 never-run `src/tests` suites; 24 perf-test failures from H1) | Any other failing file |
| E2E | Seeded: Chromium 7 failed / 33 skipped; mobile 4 / 35 | Any other failure; skip count rising |
| SEO | — | Sitemap URL count (152) and prerender file count (285) changing unexpectedly |
| Build | Chunk-size warning | New build errors; new chunk names breaking `manualChunks` |
