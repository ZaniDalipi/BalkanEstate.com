# Target Architecture — BalkanEstateAI

> Phase 1 deliverable. **[R]** The whole document is a recommendation, built on the current stack: React 18, Vite, React Router 7, TanStack Query, Zustand, Express 5 and Mongoose. It adds no new runtime dependency.
> Guiding rule: **change structure only where it removes a real problem** listed in [ARCHITECTURE_AUDIT.md](ARCHITECTURE_AUDIT.md). Simple CRUD stays simple.

## 1. Principles

1. **A modular monolith, not microservices.** One SPA and one API. Modules are folders with a public `index.ts`, not packages.
2. **Each concern has one owner.**
   - Server data lives in TanStack Query, owned by a feature's `api/`.
   - Cross-page UI state lives in Zustand.
   - "Which page, which id, which tab" lives in the URL.
   - Everything else is `useState`.
3. **Layers only where a feature has real domain rules.** Residences, billing, map and listing feeds get `domain/`. Blog and calculators do not.
4. **Contracts first.** The API response shapes are consumed by the SPA, `functions/` (OG/SEO) and the prerender script, so a module move must never change a URL or a response shape.
5. **Migrations go through shims.** The old path re-exports from the new one until it has 0 importers. Then it is deleted.

## 2. Frontend target

### 2.1 Evaluation of the proposed structure

| Proposed | Verdict | Reason |
|---|---|---|
| `src/app/` | **Keep** (exists) | Shell, providers, router, stores, error boundaries are already here |
| `src/routes/` | **Reject** | Routing lives in `src/app/router/` (`paths.ts`, `routes.tsx`, `routeElements.tsx`) and the repo rules point there. A second place would duplicate it. Pages stay inside their features |
| `src/features/` | **Keep, consolidate** | 46 folders become about 30 domains (§2.3) |
| `src/shared/` | **Keep, purify** | Generic code only. Domain helpers move out (`subscriptionHelpers`, `z360Tour`, `villaMarker`, `NotificationCenter`) |
| `src/infrastructure/` | **Adopt (new)** | A home for `httpClient`, token, CSRF and payload encryption (moved from `src/shared/api`), the socket client, Sentry, analytics/ads loaders, the service worker bridge, and `mediaConfig` |
| `domain/ data/ presentation/` inside features | **Adopt selectively** | Only for complex features (§2.4). The global `src/domain` + `src/data` attempt is retired |

### 2.2 Layout

```text
src/
├── app/                      # shell: providers, router (paths, routes, guards), layout, stores, boundaries
│   ├── router/               # unchanged URLs; the only place routes are declared
│   ├── providers/            # QueryProvider, AuthSessionProvider (from AppContext), SocketProvider
│   ├── layout/               # MainLayout, Header, Sidebar, Footer (moved from components/shared)
│   └── store/                # uiStore (modals, selection) — the only global client store
├── features/
│   └── <feature>/
│       ├── api/              # <feature>Api.ts (calls httpClient), <feature>Keys.ts, query/mutation hooks
│       ├── components/       # UI; pages are named *Page.tsx
│       ├── hooks/            # stateful flows that are not queries
│       ├── utils/            # pure functions, unit-tested
│       ├── types.ts          # feature-only types (shared ones live in src/shared/types)
│       └── index.ts          # PUBLIC API: what other features and the router may import
├── shared/                   # depends on nothing in features/ or app/
│   ├── components/ui/        # primitives (Button, Modal, Toast, StarRating, Skeleton …)
│   ├── components/seo/       # SEO, schemas (from src/components/seo)
│   ├── hooks/  utils/  geo/  places/  i18n helpers
│   ├── types/                # cross-feature domain types (one definition each)
│   └── query/queryKeys.ts    # re-export index of feature key factories only
├── infrastructure/
│   ├── http/                 # httpClient, tokenService, csrf, payloadEncryption, config
│   ├── realtime/             # single Socket.IO client + typed event map
│   ├── media/                # optimizeImageUrl, imageSrcSet (from config/mediaConfig)
│   ├── monitoring/           # sentry, logger (one)
│   └── pwa/                  # SW registration, push bridge
└── i18n/                     # unchanged (locales/{lang}/{ns}.json)
```

The repo root keeps only entry files: `index.html`, `index.tsx`, `App.tsx` (shrunk to the provider stack), and configuration.

### 2.3 Feature consolidation

| Target feature | From |
|---|---|
| `properties` | `properties`, `property-details`, `src/components/property`, `rental` (listing mode), `comparison` |
| `listing-editor` | `seller` (create and edit listing form) |
| `search` | `search` (+`ai`, `splitView`, `filters`), `villas` search page as a mode |
| `map` | `map` (generic map primitives move to `shared/map`) |
| `residences` | `developments` (internal name kept for the URL `/developments`) |
| `agencies` | `agencies`, `agency-dashboard`, `agents`, root `components/AgencyDetailPage.tsx`, `components/AgenciesListPage.tsx`, `components/agency-detail/*` |
| `billing` | `pricing`, `subscription`, `payments`, `components/shared/{SubscriptionManagement,PaymentWindow,upgrade-plan-card,subscription}` |
| `promotions` | `promotions` |
| `ad-slots` | `promo` (renamed: ad slots, not listing promotion) |
| `messaging` | `messaging`, `conversations`, `inquiries` |
| `saved` | `saved` |
| `notifications` | `notifications`, `src/shared/components/NotificationCenter.tsx` |
| `account` | `credentials`, `onboarding`, `components/shared/MyAccountPage.tsx`, `ProfileStatistics` |
| `auth` | `auth` + the session part of `context/AppContext` |
| `listing-feeds` | `listing-sources` |
| `open-houses` | `open-houses`, `auctions`, `listing-events` (one "listing events" domain) |
| `content` | `blog`, `guides`, `legal`, `home/useRealEstateNews`, `components/shared/HowItWorksPage.tsx` |
| `market` | `market-pages`, `cities`, `valuation` (market reference), `calculators` |
| `business-directory`, `admin`, `analytics` (+`view-stats`), `home`, `hints` (+`achievements`), `contact`, `videos`, `room-styler` | Unchanged names |

This leaves about 28 features. Names that appear in URLs (`/developments`, `/business-directory`) do not change, because folder names never reach URLs.

### 2.4 Complex features: layered internals

Used by `residences`, `billing`, `map`, `listing-feeds` and `listing-editor`:

```text
features/residences/
├── domain/        # pure rules: pricing, availability, unit status, permissions (no React, no fetch)
├── data/          # api calls, DTO→model mappers, query keys and hooks
├── presentation/  # components, page hooks
├── tests/         # cross-layer tests (unit tests stay next to their files)
└── index.ts
```

`developments` already has `utils/` and `validation/` folders full of pure logic. These become `domain/` by moving files, not by rewriting them.

### 2.5 State ownership (target)

| State | Owner | Replaces |
|---|---|---|
| Current user and session | `features/auth/api/useCurrentUser` (Query) + `infrastructure/http/tokenService` | `AppContext.currentUser`, `isAuthenticated` |
| Properties, saved homes, saved searches, conversations | Feature queries | `AppContext.properties`, `savedHomes`, `savedSearches`, `conversations` |
| Modals, selection, alert dialog | `app/store/uiStore` (Zustand, with selectors) | `AppContext` modal flags, `AlertContext`, `AppContext.alertDialog` |
| Search filters and map bounds | URL search params (+ persistence for the last search) | `AppContext.searchPageState`, dead `filterStore` |
| Comparison list | `features/properties` small Zustand store (persisted) | `AppContext.comparisonList` |
| Toasts and confirmations | `shared/hooks/useNotification`, `useConfirmation` | Overlap with `AlertContext` |

## 3. Backend target

### 3.1 Evaluation

| Proposed | Verdict |
|---|---|
| `modules/<domain>/` | **Adopt.** Each module holds its routes, controller, service and validation, and re-exports its models |
| `shared/` | **Adopt.** `http/` (AppError, asyncHandler, error middleware, `validate`), `ids/` (idObfuscation), `db/` (`withOptionalTransaction`, `escapeRegex`) |
| `infrastructure/` | **Adopt.** `mail/` (provider + renderer), `storage/` (R2, mediaService), `ai/` (one Gemini client), `payments/` (Paysera, Google Play, App Store adapters + factory), `geo/` (Nominatim, Overpass, OSRM clients), `push/`, `cache/` (redis), `realtime/` (socket instance) |
| `middleware/`, `config/` | **Keep** |
| `workers/` | **Adopt.** One place for cron, jobs and workers, started once after the DB connects |
| `domain/ application/ infrastructure/ presentation/` per module | **Only for `residences`, `billing` and `listing-feeds`.** Elsewhere `routes → controller → service` is enough |

### 3.2 Layout

```text
backend/src/
├── server.ts                 # composition only: config → db → app → sockets → workers → listen → shutdown
├── app.ts                    # express app: security, parsers, csrf, module routers, error middleware
├── modules/
│   ├── content/              # pilot: articles, news, testimonials, site-content
│   │   ├── content.routes.ts         # same paths as today (/api/articles, /api/news, /api/admin/articles…)
│   │   ├── articles.controller.ts    # HTTP mapping only
│   │   ├── articles.service.ts       # queries + rules
│   │   ├── news.service.ts           # from services/newsService.ts + services/news/*
│   │   ├── content.validation.ts     # express-validator chains
│   │   ├── models.ts                 # re-export of models/Article, models/News (model names unchanged)
│   │   └── index.ts                  # { contentRouter, adminContentRouter, newsJobs }
│   ├── properties/  residences/  agencies/  billing/  promotions/  messaging/ …
├── shared/  infrastructure/  middleware/  config/  workers/
├── models/                   # stays during Phases 2–4; files move into modules last (Phase 4, final batch)
└── scripts/ seeds/ migrations/
```

**Models.** Collection names come from model names (no explicit `collection`), so moving a model *file* is safe as long as the `mongoose.model('<Name>', …)` string stays the same. Moving the files is still left for last, because `models/User` has 98 importers and the move adds churn without much benefit.

### 3.3 Backend modules (from the verified domains)

| Module | Routes today | Notes |
|---|---|---|
| `auth` | authRoutes, credentialRoutes | Token lifecycle fixes (S9) belong here |
| `users` | userController, roleChangePolicy, activityLog | |
| `properties` | propertyRoutes, favoriteRoutes, salesHistory, measurement, viewing, inquiry, openHouse, archivedListing, listingEvents, auction | Large; split into submodules |
| `residences` | developmentRoutes, developmentDashboardRoutes, residence billing, residence OG | Already service-oriented; mostly moves |
| `agencies` | agencyRoutes, agencyDashboardRoutes, agencyFavorite, agencyJoinRequest, agentRoutes, agentRequestRoutes, savedAgentRoutes | Merge the duplicate join-by-code flows |
| `billing` | paymentRoutes, subscriptionRoutes, webhookRoutes, productRoutes, couponRoutes, discountCodeRoutes, licenseRoutes, bankExportRoutes, agencyFeaturedSubscriptionRoutes | Transactions and idempotency; remove the dead Stripe code after checking |
| `promotions` | promotionRoutes, promotionPlanRoutes, adBannerRoutes | Delete the dead `promotionController.ts` after checking |
| `messaging` | conversationRoutes, chat socket | |
| `notifications` | notificationRoutes, pushRoutes, emailService users | |
| `search` | savedSearchRoutes, savedCityRoutes, property alerts job, aiSearchQuery | |
| `market` | cityMarketDataRoutes, marketPageRoutes, cityShowcaseRoutes, villaDestinationRoutes, neighborhoodInsightsRoutes, propertyValuationRoutes | |
| `geo` | geocoding, pois, routing, terrain, cadastre, mapProxy, imageProxy | Mostly thin proxies; mostly infrastructure |
| `listing-feeds` | listingSourceRoutes, userListingSourceRoutes, importReview | Adapters move to `modules/listing-feeds/adapters` |
| `content` | articleRoutes, newsRoutes, testimonialRoutes, siteContentRoutes, ogRoutes, sitemapRoutes, fileRoutes | **Pilot** |
| `analytics` | analyticsRoutes, viewStatsRoutes | |
| `gamification` | achievementRoutes, gameRewardRoutes | |
| `ai` | aiRoutes, videoRoutes | |
| `admin` | adminRoutes, admin* controllers | A composition layer: it calls module services and owns no queries |

### 3.4 Request pipeline (target)

```
security (helmet, hpp, csp) → parsers → mongo sanitize (after parsing) → xss → rate limit → csrf
  → module router → validate(schema) → protect/authorize → asyncHandler(controller) → service → model
  → error middleware (AppError → current response shape, unknown → 500 + Sentry)
```

Response shapes stay as they are. The error middleware reproduces today's `{ message }` / `{ message, errors }` bodies.

## 4. Monorepo: `apps/web`, `apps/api`, `packages/`

**Verdict: not justified now. Revisit in Phase 5.**

| For | Against |
|---|---|
| DTO types could be shared by the SPA, the API and `functions/` | Moving the whole repo touches every path, both Dockerfiles, CI, `deploy.yml`, Vite and TS aliases, Pages Functions, and `scripts/prerender.mjs`, with a large blast radius |
| Separate dependency sets already exist (two `package.json`) | The duplicated types can be fixed inside the current layout |
| | There is no second app or package to share with besides `functions/` |

**Phase 5 alternative:** a single `contracts/` folder (pure TypeScript types plus id helpers) imported by the frontend through an alias and by the backend through a TS path. It needs no workspace tooling. Introduce npm workspaces only if a third consumer appears.

## 5. What does not change
- Every URL, the language prefix scheme, and `paths.ts` builder names.
- API paths, methods, request and response shapes, status codes, and socket event names.
- Mongoose model names, collection names, schemas and indexes.
- The Cloudflare Pages + Functions deploy and both Docker paths.
- i18n file layout and keys.
- `optimizeImageUrl` / R2 layout.
