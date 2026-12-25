# Architecture Audit — BalkanEstateAI

> Phase 1 deliverable. Every finding is labelled:
> **[V]** = verified by reading code or running a command · **[A]** = assumption or inference · **[R]** = recommendation.
> Severity: **Critical** (security or data integrity in production) · **High** (blocks safe migration or causes recurring bugs) · **Medium** (maintainability cost) · **Low** (tidy-up).
> Structure and runtime are described in [CURRENT_ARCHITECTURE.md](CURRENT_ARCHITECTURE.md). Diagrams are in [DEPENDENCY_ANALYSIS.md](DEPENDENCY_ANALYSIS.md).

## 0. Summary

**Overall assessment.** BalkanEstateAI is a large, working, feature-rich modular monolith *in intent*. The newest code (`src/features/*`, `src/app/router`, `backend/src/services/developments`, the listing-feed adapters) is well factored and well tested. The older core is not:

- Frontend: the root `components/`, `context/AppContext`, `services/apiService`, `types.ts`.
- Backend: fat controllers, route files that query the database, `emailService`.

These older parts stay load-bearing, and they are where the duplication, security gaps and coupling sit. The architecture problem is **unfinished migrations layered on each other**, not a wrong stack. Express, MongoDB, React Query and Zustand are all adequate. No technology replacement is recommended.

### Strengths [V]
1. **Routing is clean and centralised.** `src/app/router` has `paths.ts` builders, language-prefixed routes via `LanguageGate`, guarded route groups, and every page is lazy-loaded.
2. **A canonical HTTP client exists** (`src/shared/api/httpClient.ts`): in-memory access token, refresh rotation, CSRF, payload encryption.
3. **Feature slices exist and are mostly sensible.** 46 folders under `src/features`, and the best ones (`open-houses`, `listing-events`, `developments`) follow `api/components/hooks/utils` with co-located tests.
4. **Testing is substantial.**
   - 419 frontend test files and 170 backend test files.
   - The developments domain is particularly well covered: 126 frontend and 55 backend tests, including a permission matrix.
5. **The backend developments and billing services show the target pattern already.** They have service-level errors (`ValidationError`, `ForbiddenError`), `withOptionalTransaction`, and a permission matrix in `middleware/developmentAuth.ts`.
6. **The listing-feed pipeline is properly pluggable.** `services/listingAdapters/*` has RSS, JSON, XML, JSON-LD, HTML and custom-API adapters, plus a detector, normalizer and resume queue.
7. **Security groundwork is broad.** Helmet, CSP nonces, hpp, layered rate limiters, CSRF, id obfuscation, an SSRF guard, a redacting logger, and payload encryption.
8. **Image handling is centralised.** `config/mediaConfig.ts` on the frontend; `services/mediaService.ts` + R2 + the `MediaAsset` collection on the backend.
9. **i18n discipline:** 10 locales with namespaced JSON files.

### Top 10 architectural problems

| # | Problem | Severity | Key evidence |
|---|---|---|---|
| 1 | Security middleware and authorization gaps | Critical | `backend/src/middleware/security.ts:756` runs `mongoSanitization` before `express.json` (`server.ts:282`); `routes/agentRequestRoutes.ts:20-22` has `protect` only; `activate-test-pro` |
| 2 | Three HTTP stacks plus ~85 raw `fetch` calls to our own API | High | `services/apiService.ts`, `src/data/api/httpClient.ts`, `components/shared/SubscriptionManagement.tsx` (16 raw fetches) |
| 3 | `AppContext` is a god-store that duplicates server state | High | `context/AppContext.tsx` (823 LOC, 52 actions, 111 importers, holds properties, savedHomes, savedSearches, conversations) |
| 4 | Two frontend trees that import each other | High | ~735 `src`→root import statements; root `components/` → `src/features` 48 |
| 5 | Backend controllers hold business logic and run queries directly | High | 74 of 91 controllers import models; `agencyController.ts` 3,629 LOC, 83 queries; DB queries inline in route files (`adminRoutes.ts` 1,565 LOC, 28 handlers) |
| 6 | No transaction boundaries on multi-document money and membership writes | High | `agencyController.removeAgentFromAgency`, `agencyJoinRequestController.approveJoinRequest`, payment webhook handlers, `cron/index.ts:172-228` |
| 7 | Inconsistent error handling and validation | Medium | ~637 try/catch blocks in controllers, none call `next(err)`; express-validator in 2 files; ~25 scattered error classes |
| 8 | Duplicated types, query keys and components | Medium | 37 types defined twice, `UserRole` enum ×3; 28 key factories outside `queryKeys.ts`, overlapping roots; 6 UI components duplicated |
| 9 | Process model assumes a single instance | Medium | ~30 cron/interval jobs with no lock, in-memory rate limiters and job stores, workers start before the DB, no graceful shutdown |
| 10 | Quality gates are missing, so regressions go unnoticed | High (for the migration) | CI runs no tests; the root `tsc` reports 6,549 errors (6,484 come from backend tests it shouldn't include); no linter; 4 backend tests never run |

---

## A. Frontend

### A1. Three HTTP stacks and raw fetch — **High** [V]
- **Evidence:**
  - `src/shared/api/httpClient.ts` (canonical, 324 LOC).
  - `services/apiService.ts` (2,570 LOC, 123 exports): its own `getApiUrl` at :36 and its own `apiRequest` with retry at :147. 51 importers, including `context/AppContext.tsx`.
  - `src/data/api/httpClient.ts` (211 LOC) with 8 `*ApiClient` classes.
  - `utils/api.ts`.
  - 125 raw `fetch(` calls in 56 files, about 85 of them to our own API. Largest: `components/shared/SubscriptionManagement.tsx` (16, e.g. :277 `fetch(\`${API_URL}/products?role=seller\`)`), `components/shared/MyAccountPage.tsx` (12), `components/AgencyDetailPage.tsx` (11), `features/admin/components/ArticleManager*.tsx` (7), `features/blog/*` (5), `src/app/router/routeElements.tsx:206`.
- **Why it matters:** requests outside `httpClient` miss refresh-on-401, the CSRF header, the `session-expired` event and consistent errors. That shows up as random logouts and 403s on mutations, and every change to auth has to be made in several places.
- **[R]** Make `httpClient` the only way to reach our API. Move calls into each feature's `api/` file. Retire `apiService` one endpoint group at a time and delete `src/data` at the end.
- **Migration risk:** Medium. Payload encryption and the response envelope differ per stack, so each endpoint group needs a contract test.

### A2. `AppContext` god-store duplicates server state — **High** [V]
- **Evidence:**
  - `context/AppContext.tsx`: `useReducer` with 52 action types.
  - It fetches `properties` itself (`apiGetProperties`, :607), and holds `savedHomes`, `savedSearches`, `conversations` + messages, the comparison list, search page state (including AI chat history), all modal flags, the alert dialog and the agency/subscription state.
  - It calls `apiGetMyData` 4 times and connects `socketService`.
  - The same data also lives in TanStack Query: `features/saved/api/savedKeys.ts`, `features/conversations/api/conversationKeys.ts`, `features/properties/api/propertyKeys.ts`, `features/auth/api/authKeys.ts`.
  - 29 reads of `state.properties`, `state.savedHomes`, `state.savedSearches` and `state.conversations` across 15 files. AppContext invalidates the Query cache only once (:682).
  - Zustand `uiStore` repeats its modal flags; `filterStore` repeats `searchPageState` and has 0 importers.
- **Why it matters:**
  - Two sources of truth: saving a home in one place may not show in another.
  - Every dispatch re-renders the 111 consumers of the context **[A]**: it is a single context value with no selector split.
  - Auth, sockets and data loading are bundled into one provider that is hard to test.
- **[R]** Split it by ownership:
  - auth session → `features/auth` (`useCurrentUser` query + a small auth store)
  - saved items, conversations, properties → their feature queries
  - modals → `uiStore`
  - search page state → URL params plus the existing filter persistence
  - socket connection → an infrastructure provider

  Do this one slice at a time behind the same `useAppContext()` facade, so consumers don't change until the end.
- **Migration risk:** High. Auth bootstrap and the redirect after login depend on it.

### A3. Two source trees that import each other — **High** [V]
- **Evidence:**
  - `vite.config.ts:328` maps `@/components|utils|context|constants|config` to the root and `@/shared|features|app|…` to `src/`.
  - `tsconfig.json` `"@/*": ["./*", "./src/*"]` tries the root first.
  - Import statements from `src` into the root: `types.ts` 148, `constants.ts` 136, `components/` 113, `config/` 110, `utils/` 87, `context/` 71, `services/` 56.
  - Root `components/` → `src/features` 48; `context/` → `src/app` 4.
- **Why it matters:**
  - No folder can be moved alone.
  - "Where does X live?" has two answers.
  - Vite and TypeScript resolve `@/hooks/X` differently (Vite → `src/hooks`, TS → root `hooks/` first), which is a latent bug if names ever collide.
- **[R]** Move the root folders into `src/` on a schedule (Phase 3), each move with a re-export shim at the old path, which is removed once it has 0 importers. Then make the aliases resolve one way only.
- **Migration risk:** Medium. Mechanical, but it touches hundreds of imports.

### A4. God components that mix data access, state and rendering — **High** [V]

| File | LOC | useState | useEffect | raw fetch |
|---|---|---|---|---|
| `components/AgencyDetailPage.tsx` | 3,696 | 35 | 14 | 11 |
| `components/shared/MyAccountPage.tsx` | 2,410 | 42 | 10 | 12 |
| `components/shared/SubscriptionManagement.tsx` | 2,302 | 25 | 6 | 16 |
| `components/shared/PaymentWindow.tsx` | 1,612 | 14 | 4 | 4 |
| `components/shared/AgencyCreationModal.tsx` | 1,085 | 14 | 6 | 1 |
| `src/features/property-details/components/PropertyDetailsPage.tsx` | 1,489 | 20 | 7 | — |

- Hooks that have grown past 1,800 LOC: `features/map/components/useGoogleMap.ts` (2,254), `features/seller/components/useListingForm.ts` (1,898), `features/map/components/use3DMap.ts` (1,789).
- `docs/architecture/REFACTORING_PLAN.md` (2025-11) planned to split `PropertyDetailsPage` when it was 1,230 LOC; it is now 1,489.
- `CLAUDE.md` sets a ~150-line target for components.
- **[R]** Split along real seams (section components plus a hook per flow plus an api module). Do not split just to reach a line count.
- **Migration risk:** High for AgencyDetailPage and the billing pages, because they sit on payment and agency-permission paths.

### A5. Query keys are not centralised in practice — **Medium** [V]
- **Evidence:**
  - `src/shared/query/queryKeys.ts` has 25 factories. 28 more live in features.
  - Duplicate root keys: `['properties']` (`queryKeys.ts:98` and `features/properties/api/propertyKeys.ts`), `['agencies']` (×3), `['admin']` (×3), `['agents']` (×3), `['conversations']` (×2), `['auth']` (×2).
  - 46 inline literal keys (e.g. `features/pricing/hooks/usePricingData.ts:122` `['products']`, `features/blog/hooks/useArticles.ts:17`).
  - `queryKeys.promotionPlanKeys.all = ['promotion-plans']`, but all queries and invalidations use `['promotionPlans']`, so the factory is dead.
- **Why it matters:** two key shapes under one root make `invalidateQueries({queryKey:['properties']})` invalidate (or miss) the wrong things. Literal keys drift.
- **[R]** Each feature owns one key factory in `features/<f>/api/<f>Keys.ts`. `queryKeys.ts` becomes a re-export index, and the CLAUDE.md rule is updated to match. Add a lint rule against literal `queryKey` arrays in Phase 3.
- **Migration risk:** Low, if each change comes with a test that checks invalidation.

### A6. Duplicate types, including a triple `UserRole` enum — **Medium** [V]
- **Evidence:**
  - 37 exported names (`Property`, `User`, `Agency`, `Agent`, `Conversation`, `SavedSearch`, `Filters`, `Seller`, …) are defined in both `types.ts` (976 LOC) and `src/shared/types/*`.
  - `UserRole` is an enum in `types.ts`, `src/shared/types/user.types.ts` and `src/domain/entities/User.ts`. Enums are nominal, so the three are not interchangeable.
  - Local redefinitions: `features/admin/components/usePropertyManager.ts` (`Property`), `useUserManager.ts` (`User`).
  - The 65 frontend type errors include type drift, e.g. `src/shared/query/hooks/useProducts.ts:116-168` uses `listingsLimit` and `promotionCoupons`, which `Product` doesn't have.
- **[R]** One definition per type. Shared types go in `src/shared/types`, feature-only types in the feature. `types.ts` becomes re-exports only, then is removed. Phase 5 decides whether API DTOs are shared with the backend.
- **Migration risk:** Low–Medium.

### A7. Feature coupling and leaky shared folders — **Medium** [V]
- **Evidence:**
  - 232 cross-feature import statements covering 114 feature pairs; 12 pairs import each other (`developments↔map` 5/12, `property-details↔rental` 4/3, `agencies↔agency-dashboard`, `listing-sources↔seller`, `properties↔saved`, `search↔seller`, …).
  - `src/components/property/PropertyContact.tsx` imports calculators, rental, inquiries and open-houses.
  - `src/components/property/SimilarProperties` imports `features/property-details`, which imports `src/components/property`.
  - `src/shared` holds domain code (`utils/subscriptionHelpers.ts`, `utils/z360Tour.ts`, `map/villaMarker.ts`, `components/NotificationCenter.tsx`, which uses `services/socketService`).
  - Most feature `index.ts` barrels have 0 importers; consumers deep-import.
- **[R]** See [DEPENDENCY_RULES.md](DEPENDENCY_RULES.md): the public API through `index.ts`, `shared` never imports features, and `src/components/property` merges into `features/properties`.
- **Migration risk:** Medium.

### A8. Overlapping feature folders — **Medium** [V]
- `messaging` and `conversations` both define `['conversations']` keys.
- `promo` (ad slots) and `promotions` (paid listing promotion) have different purposes but confusing names. **[R]** Keep them separate but rename: `ad-slots` and `promotions`.
- `pricing`, `subscription` and `payments`, plus the legacy `components/shared/{SubscriptionManagement,PaymentWindow}`, form one billing domain spread across 4 places.
- `properties`, `property-details`, `seller` and `src/components/property`: the property domain is spread across 4 places.

### A9. Dead and duplicate code — **Low** [V]
All of these have 0 importers in the import graph. Each will be checked again before removal (dynamic imports, string paths, tests).

- `hooks/usePromotions.ts`
- `src/app/store/filterStore.ts`
- `utils/cityData.ts`, `utils/location.ts` (0 bytes), `utils/e2eEncryption.ts`
- `constants/index.ts` (shadowed)
- 15 legacy components: `components/EnterpriseCreationForm.tsx`, `Map/CadastreLayer.tsx`, `Map/SelectableCadastreLayer.tsx`, `shared/{AnimatedCounter,BottomNav,HeroSearchSection,Loader3D,PromotionOfferModal,StepByStepGuide}.tsx`, `ui/{apple-liquid-glass-switcher,liquid-glass,text-scroll-animation}.tsx`, and 3 barrels
- 6 `src/components/ui` files
- `src/features/index.ts`, `src/shared/index.ts`
- `src/i18n/TranslationContext.tsx` (no provider)
- `auth/components/ExampleAuthUsage.tsx`

Duplicated UI: `StarRating`, `ListingCardSkeleton`, `Toast`, `AlertDialog` (near-identical), `Modal`, `NumberInputWithSteppers`, `FooterCityscape` (diverged). Two loggers: `src/utils/logger.ts` and `src/shared/utils/logger.ts`.

### A10. Routing gaps — **Medium** [V]
- Private pages (`saved-*`, `inbox`, `account`, `create-listing`, `edit-listing/:id`) check auth inside the page instead of using `SignedInRoute`. The behaviour differs per page.
- `analytics` has no guard and no noindex.
- **[R]** Wrap them in `SignedInRoute` without changing any URL (Phase 3, routing batch).

### A11. Frontend tooling — **High** (for the migration) [V]
- `tsconfig.json` is **not strict**, although `CLAUDE.md` says "TypeScript strict".
- `include: ["**/*.ts","**/*.tsx"]` with no `exclude` pulls in `backend/**` and `functions/**`, so `npx tsc --noEmit` reports 6,549 errors, of which only 65 are frontend errors.
- `.github/workflows/ci.yml` "Type check frontend" runs `npm run type-check || npx tsc --noEmit`. The script doesn't exist, and the fallback fails. **[V] Confirmed in GitHub Actions:** every recent `CI` run on `main` fails at this step and the build jobs are skipped, while the separate `Deploy` workflow still ships to Cloudflare.
- No ESLint or Prettier.
- `vitest.config.ts` includes only `src/**`.
- **[R]** A dedicated `tsconfig.app.json` scoped to the frontend, a `type-check` script, and tests in CI. This is the Phase 2 prerequisite.

---

## B. Backend

### B0. Route mounts (`server.ts`) [V]

| Domain | Base paths → route files |
|---|---|
| Auth & users | `/api/auth` (authRoutes, +sensitiveRateLimiter), `/api/credentials` |
| Properties | `/api/properties`, `/api/favorites`, `/api/sales-history`, `/api/measurements`, `/api/valuations` (+aiRateLimiter), `/api/viewings`, `/api/inquiries`, `/api/open-houses` |
| Residences | `/api/developments`, `/api/dashboard/developments` |
| Agencies & agents | `/api/agencies`, `/api/agency-dashboard`, `/api/agency-favorites`, `/api/agency-join-requests`, `/api/agents`, `/api/agent-requests`, `/api/saved-agents`, and `agencyFeaturedSubscriptionRoutes` mounted at bare `/api` |
| Billing | `/api/payments` (+paymentRateLimiter), `/api/subscriptions` (+paymentRateLimiter), `/api/webhooks`, `/api/products`, `/api/coupons`, `/api/discount-codes`, `/api/license`, `/api/bank-exports` |
| Promotions & ads | `/api/promotions`, `/api/promotion-plans`, `/api/promo-slots` and `/api/ad-banners` (same router mounted twice) |
| Search & saved | `/api/saved-searches`, `/api/saved-cities` |
| Messaging & notifications | `/api/conversations`, `/api/notifications`, `/api/push` |
| Market & cities | `/api/cities`, `/api/market-pages`, `/api/market-prices`, `/api/city-showcase`, `/api/villa-destinations`, `/api/neighborhood-insights` (+ai) |
| Geo | `/api/geocoding`, `/api/pois`, `/api/routing`, `/api/terrain`, `/api/cadastre`, `/api/map`, `/api/image-proxy` |
| Content & SEO | `/api/articles`, `/api/news`, `/api/testimonials`, `/api/site-content`, `/api/og`, `/` (sitemapRoutes), `/api/files`, `/api/videos` |
| AI | `/api/ai` (+aiRateLimiter) |
| Feeds | `/api/listing-sources` (+sensitive), `/api/admin/listing-sources` (+sensitive, applied twice) |
| Analytics & gamification | `/api/analytics`, `/api/view-stats`, `/api/achievements`, `/api/game-rewards` |
| Admin | `/api/admin` (+sensitiveRateLimiter) |

### B1. Security findings — **Critical/High** [V unless marked]

| # | Finding | Evidence | Severity |
|---|---|---|---|
| S1 *(fixed in Phase 4)* | NoSQL body sanitizing never sees a parsed body | `middleware/security.ts:756` `app.use(mongoSanitization)` runs inside `applySecurityMiddleware` (`server.ts:279`), before `express.json` (`server.ts:282`). It is not re-applied after parsing (only `xssSanitizer` is, at `server.ts:338`). `express-mongo-sanitize` is installed but never imported. Mongoose `sanitizeFilter` is off. The test `__tests__/security-nosql-sanitization.test.ts` exercises the middleware on its own, so it passes. **Reproduced at runtime:** wired in `server.ts` order, `{"email":{"$gt":""}}` reaches the route unchanged; with the parser first it becomes `{"_gt":""}` ([BASELINE §2.6](BASELINE_VALIDATION.md#26-runtime-security-probes-local-server-only)) | **Critical** |
| S2 *(fixed in Phase 4)* | Agent-request data is open to any signed-in user | `routes/agentRequestRoutes.ts:17-22`: `GET /`, `GET /stats`, `GET /agent/:agentId`, `PATCH /:id/status` require only `protect`. `controllers/agentRequestController.ts` (`getAllAgentRequests` ~:306, `updateAgentRequestStatus` ~:362, `getAgentRequestStats` ~:409) has no role or ownership filter; it populates agent name, email and phone | **Critical** (personal data exposure plus unauthorized changes) |
| S3 | Test subscription endpoint is reachable outside production | `routes/subscriptionRoutes.ts:29` `POST /activate-test-pro`; `subscriptionController.ts:711` blocks only `NODE_ENV==='production'`. `backend/package.json` runs staging with `NODE_ENV=staging` | **High** (free Pro on staging; Critical if production ever runs without `NODE_ENV=production`) |
| S4 | Paysera callback is blocked by CSRF | `routes/paymentRoutes.ts:77` `POST /paysera/webhook` sits under `/api/payments`. `middleware/csrf.ts:60` `EXEMPT_PATHS` holds `/webhooks/`, but `req.path` here is `/payments/paysera/webhook`. **Reproduced at runtime:** a POST without the CSRF cookie gets `403 CSRF_TOKEN_MISSING`; a GET falls through to the SPA (200 HTML). The handler is unreachable either way. **[A]** Remaining unknown: whether payments still get confirmed through the user's return (`GET /paysera/verify/:orderId`, authenticated) and the reconciliation worker | **High** (server-to-server payment confirmation doesn't work) |
| S5 *(fixed after Phase 4, `99c92e02d`)* | `$regex` built from user input without escaping | `controllers/inquiryController.ts:264-265` (`location` from a public POST); `controllers/agentRequestController.ts:107-108` (public POST); `services/proBuyerEmailService.ts:122-150` (saved-search `city`/`country`/`query`, re-read and confirmed). **Checked and not affected:** `services/developments/billing/residenceCodeService.ts:61` (input validated to letters, digits and dashes first) and `agencyController.ts:2906` (`ownerId` comes from the database, not the request). `utils/escapeRegex.ts` exists and is used elsewhere | **High** (ReDoS / unintended matches) |
| S6 | Mass assignment | `controllers/userListingSourceController.ts:139` `ListingSource.create({...req.body, …})` for normal users: they can set `enabled`, `rateLimitRpm` and counter fields. The update path (:154) uses an allowlist. Admin only: `routes/productRoutes.ts:131` `Product.create(req.body)`, `promotionPlanController.ts:66,96` | **Medium** |
| S7 | Admin VPN gate is defined but never used | `middleware/adminAuth.ts:133` `requireAdminAccess = [checkVPNAccess, checkAdminRole]` has no route consumers; `checkVPNAccess` would trust the `Host` header anyway | **Medium** (the defence a comment promises does not exist) |
| S8 | Socket relays the message object the client sent | `sockets/chatSocket.ts:154-182` checks membership and sender id, then forwards `data.message` without saving or checking it. Peers can see content that was never stored. `sockets/propertySocket.ts:324` `io.emit('listing:ingestProgress')` broadcasts every user's import progress to all clients | **Medium** |
| S9 | Token lifecycle | `services/refreshTokenService.ts:290` `isTokenValidAfterPasswordChange` is never called, so access tokens survive a password change for up to 1 hour. Refresh rotation does read-splice-save without atomicity and has no reuse detection. Socket auth (`chatSocket.ts:67-80`) doesn't check the token type | **Medium** |
| S10 | Purchase tokens in logs | `services/googlePlayService.ts` logs the full `purchaseToken` on acknowledge, cancel and refund (`paymentLogger.info(\`Acknowledged Google Play purchase: ${purchaseToken}\`)` etc.; re-read and confirmed) | **Medium** |
| S11 | `requireVerifiedEmail` is never used | `middleware/auth.ts` | **Low**; this is a product decision |
| S12 | Raw MongoDB ids leak through `.lean()` queries | The global `toJSON` id obfuscation (`config/database.ts`) does not run on `.lean()` results. **Found by the E2E run:** `e2e/id-obfuscation.spec.ts` fails because `GET /api/cities/featured` (`services/cityMarketDataService.ts:790-793`, `.lean()`) returns raw `_id`s. With seeded data the E2E run shows the same for the **property list** (`e2e/id-obfuscation.spec.ts:93`), and `GET /api/agencies` returns raw `_id`s as well. There are 311 `.lean` calls in controllers, services and routes, and only 20 files encode ids by hand (`encodeId`, `encodeRefsOnJSON`) | **Medium** (a security-in-depth control is bypassed; ids may be enumerable) |
| S13 | Agency owner's account email and phone in a public response **[to verify]** | Unauthenticated `GET /api/agencies` populates `ownerId` with the owner **user's** `email` and `phone` (seen in the local run). This may be intended as agency contact data, but it is personal data from the user account rather than the agency's own contact fields | **Medium** (product decision needed) |
| S14 | Unknown `/api` GET paths return the SPA | Where Express also serves `dist/` (combined Docker image), `GET /api/<anything unknown>` answers 200 with `index.html` instead of a JSON 404 (seen with the Paysera GET probe) | **Low** (confusing clients and monitoring) |

**[R]** Fix S1–S5 in a small, separately approved **security hotfix batch** before Phase 2 (see [MIGRATION_PLAN.md](MIGRATION_PLAN.md#phase-15--security-hotfix-batch-proposed)). Each fix needs a regression test that runs through the real `server.ts` middleware order, not the middleware on its own.

### B2. Business logic in controllers and route files — **High** [V]
- 74 of 91 controllers import Mongoose models.
- Direct queries per controller: `agencyController` 83, `propertyController` 59, `authController` 58, `adminSubscriptionController` 46, `viewStatsController` 41, `adminController` 40, `paymentController` 35, `subscriptionController` 27.
- Route files with inline handlers that query the DB: `adminRoutes.ts` (1,565 LOC, 28 handlers, including news and article admin at :584-880), `productRoutes.ts`, `articleRoutes.ts`, `newsRoutes.ts`, `testimonialRoutes.ts`, `cityShowcaseRoutes.ts`, `villaDestinationRoutes.ts`.
- `agencyController.joinAgencyByInvitationCode` is ~350 lines.
- `cron/index.ts:172-228` writes to Agency, User and SubscriptionEvent directly.
- **[R]** Per module: thin route → controller (HTTP mapping only) → service (rules + transactions) → model. Use the developments services as the template.

### B3. Oversized and duplicated backend code — **Medium** [V]
- `services/emailService.ts`: 6,824 LOC, one class with 48 methods and inline HTML. Templates also come from `templates/emailTemplates.ts` and DB `EmailConfig` (`seeds/emailConfigSeed.ts`, 1,677 LOC) via `utils/emailTemplateRenderer.ts`, so there are three template sources.
- Dead copies:
  - `controllers/promotionController.ts` (1,562 LOC): the live code is `controllers/promotion/*`.
  - `controllers/productController.ts`: `productRoutes.ts` reimplements it.
  - Stripe `createCheckoutSession`, `handleWebhook` and `verifySession` in `paymentController.ts`: not routed.
  - `proBuyerEmailService` price-drop and saved-search alerts: the live versions are in `jobs/propertyAlertsJob.ts`.
  - `jobs/dailyActivityReportJob.initDailyActivityReportJob`: never called.
- Joining an agency by code exists twice: `/api/agencies/join-by-code` and `/api/agency-join-requests/join-by-code`.
- Subscription cancellation exists twice: `paymentController.cancelSubscription` and `subscriptionController.cancelSubscription`.
- Two Gemini SDKs: `@google/generative-ai` in `cityMarketDataService.ts`, `@google/genai` elsewhere.
- Admin and user feed controllers both manage `ListingSource`.

### B4. Missing transaction boundaries — **High** [V]
Writes with no session that touch several documents:

| Where | What |
|---|---|
| `agencyController` | 54 write calls, 0 sessions (`removeAgentFromAgency`, `joinAgencyByInvitationCode`, `deleteAgency`) |
| `agencyJoinRequestController.approveJoinRequest` | 5 writes |
| `appStoreWebhookController` | 14 writes |
| `googlePlayWebhookController` | 13 writes |
| `payseraWebhookController` | |
| `agencyFeaturedSubscriptionController` | 11 writes |
| `subscriptionController` | 12 writes |
| `couponController` | |
| `services/developments/billing/residencePurchaseService.ts` | |
| `cron/index.ts` agency expiry block | |

Transactions are already used in `subscriptionPaymentService.ts`, `authController.ts:1406` and through `utils/withOptionalTransaction.ts`.

**[R]** Add `withOptionalTransaction` when a flow moves into its module service. Payment webhooks also need idempotency keys **[A]: check whether they exist per provider**.

### B5. Error handling and validation — **Medium** [V]
- No `asyncHandler`.
- ~637 `try {` blocks in controllers; 76 controller files send their own `res.status(500)`; none call `next(err)`. The central handler (`server.ts:504-518`) therefore only sees middleware errors.
- About 25 error classes are scattered (`developmentService.ts:464,475`, `developmentListingService.ts`, `billing/billingErrors.ts`, …).
- `controllers/developmentController.ts:53` `sendServiceError` is imported by 10 other controllers, so controllers import a controller.
- Validation: express-validator only in `middleware/paymentValidation.ts` and `propertyValidation.ts`. Everything else is checked by hand; `utils/validateParams.ts` is used in 51 files.
- 52 `console.*` calls remain despite the redacting logger.
- **[R]** In `backend/src/shared/http/`: `AppError` + subclasses, `asyncHandler`, an error middleware that maps errors to the current response shapes, and a `validate(schema)` middleware. Keep **express-validator** (already a dependency) rather than adding zod; adding a dependency is a separate decision. Move `sendServiceError` into that shared module.

### B6. Process model and jobs — **Medium** [V]
- ~25 node-cron schedules in `cron/index.ts`, plus `trialManagementJob`, `updateCityMarketData`, `monthlyResetWorker`, `subscriptionExpirationWorker`, `promotion/*` and `reconciliationWorker`.
- All of them run in the API process with no distributed lock and no queue library.
- Workers start before `connectDB` completes and before `listen` (`server.ts` ~:240-275).
- No SIGTERM/SIGINT handling; `stopCronJobs` (`cron/index.ts:577`) is never called.
- In-memory: `middleware/rateLimiter.ts`, per-route limiters, `services/backgroundJobs.ts`, `services/feedResume/importQueue.ts`.
- **[A]** Production runs a single API instance today; if so, this is safe now but blocks horizontal scaling.
- **[R]** In Phase 4, move scheduling into `backend/src/workers/` behind one `startWorkers({ db })` that is awaited after the DB connects, plus graceful shutdown. Add a Mongo-based lease lock before any second instance runs. A separate worker process is a later option.

### B7. Coupling and cycles — **Low–Medium** [V]
- Cycles:
  - `services/developments/developmentService.ts` ↔ `builderProfile.ts` ↔ `residenceProfile.ts`
  - `services/listingAdapters/sitemap.ts` ↔ `services/listingDetectorService.ts`
- A model depends on a service: `models/hooks/surroundingsWarmup.ts` → `services/surroundings/surroundingsWarmer.ts`.
- Hubs: `models/User` (98 importers), `models/Property` (60), `services/emailService` (25), `services/mediaService` (24).

### B8. Backend tooling — **Medium** [V]
- `backend/tsconfig.json` is strict and `tsc --noEmit` passes.
- `jest.config.js` `testMatch` excludes `src/tests/*.test.ts` (4 subscription-counter and listing-limit tests). `TESTING.md` documents exactly those.
- Stray files: 3 Python `.whl` files (~1.4 MB) and `check-agencies.js`.
- `@playwright/test` and `react-leaflet-cluster` are runtime dependencies of the API.

---

## C. Cross-cutting

| Finding | Evidence | Severity |
|---|---|---|
| API contract consumed outside the SPA | `functions/_og-utils.ts:749` (`/articles/:slug`) and its property, agent and agency fetches; `scripts/prerender.mjs` imports `src/features/guides/data/countryGuides.js` and `market-pages/utils/marketCountries.js` | High (migration risk) |
| OG/SEO logic implemented twice | Express OG middleware (`server.ts` ~:432-487, `controllers/ogController.ts`, `businessOgController.ts`, `residenceOgController.ts`) and `functions/_og-*.ts` | Medium |
| Generated report committed | `playwright-report/index.html` is tracked while `.gitignore` lists it | Low |
| Local Docker mismatch | `docker-compose.yml` frontend on port 5173; Vite listens on 3000 (`vite.config.ts`) | Low |

## D. Assumptions to confirm [A]
1. Production runs one API instance (this affects the urgency of B6).
2. The backend is deployed as a Docker image built from `backend/Dockerfile` or the root `Dockerfile` (CI doesn't show it).
3. ~~CI's `lint` job is red because of the root `tsc`.~~ **Confirmed** (GitHub Actions, see A11).
4. Paysera: the server callback is confirmed blocked (S4). Still open: whether payments get confirmed some other way (user return to `verify/:orderId`, reconciliation worker). Check in the Paysera sandbox.
5. The ~111 AppContext consumers re-render on every dispatch (profile with React DevTools before Phase 3).

## E. Test-infrastructure findings (from the follow-up validation)
- **H1:** `backend/src/__tests__/setup.ts:39` empties every collection after each test, which breaks every suite that creates data in `beforeAll`. That accounts for 22 storage-policy and 24 performance-test failures.
- **H2:** some services `populate()` models they never import (`MissingSchemaError: "User"` in market pages). They work only because of import order in `server.ts`. Moving files in Phase 4 can break this at runtime; register all models explicitly at startup.
- 5 subscription and listing-limit suites (`backend/src/tests/*`, `renewalBugTest.spec.ts`) call removed APIs, so the billing limits have **no working tests**.
- `e2e/agency-detail.spec.ts` (15 tests) can never run: agency cards in `components/AgenciesListPage.tsx:207` are `onClick` elements without a link or test id.
- Seed scripts read `MONGO_URI`; the server reads `MONGODB_URI`.
- `functions/` imports frontend files (`config/mediaConfig`, `config/legacyCloudinary`, `src/features/market-pages/utils/*`) and a backend file (`backend/src/config/mediaVariants`). Cloudflare bundles these only at deploy time, so moving them can break link previews without any local build failing.

Details: [BASELINE_VALIDATION.md](BASELINE_VALIDATION.md) §2.3–2.6.
