# Current Architecture — BalkanEstateAI

> Phase 1 deliverable · audited on branch `refactor/modular-architecture` at commit `d49e94b` (2026-11-30).
> Feature-level behaviour (galleries, maps, residences, feeds…) is documented in the root
> [`ARCHITECTURE.md`](../../ARCHITECTURE.md), which is current. This file covers the **structure**:
> what is where, how it starts, how the parts talk, and how it ships.
>
> Every claim here was checked against the code. Counts come from an import graph over all 2,148
> frontend source files, built with the same aliases as `vite.config.ts`, and from `wc -l`.

## 1. System at a glance

| Part | Technology | Size (non-test) | Entry point |
|---|---|---|---|
| Web app (SPA) | React 18, Vite 6, React Router 7, TanStack Query 5, Zustand 5, Tailwind 4, i18next | ~2,150 files, ~290k LOC | `index.tsx` → `App.tsx` |
| API | Express 5, Mongoose, Socket.IO, node-cron | 618 files, ~140k LOC | `backend/src/server.ts` |
| Edge | Cloudflare Pages + Pages Functions | 24 files, 2.2k LOC | `functions/` |
| Build tooling | Vite + `scripts/prerender.mjs`, vite-plugin-pwa | 11 scripts | `package.json` → `build` |

```mermaid
flowchart LR
  subgraph Browser
    SPA[React SPA<br/>+ Service Worker]
  end
  subgraph Cloudflare
    Pages[Pages static dist/]
    Fn[Pages Functions<br/>OG / SEO / sitemap proxy]
  end
  subgraph BackendHost[Backend host - Docker, deploy not automated]
    API[Express API :5001<br/>+ Socket.IO + cron]
    Mongo[(MongoDB)]
    Redis[(Redis - optional)]
  end
  R2[(Cloudflare R2<br/>media)]
  Ext[Paysera · Google Play · App Store<br/>Resend/SMTP · Gemini · OSM/Overpass/OSRM<br/>external listing feeds]

  SPA -->|HTTPS /api, JWT + CSRF| API
  SPA <-->|WebSocket /socket.io| API
  SPA --> Pages
  Fn -->|fetch api.balkanestateai.com/api| API
  API --> Mongo
  API -.-> Redis
  API --> R2
  SPA -->|images via optimizeImageUrl| R2
  API --> Ext
```

## 2. Directory inventory

### 2.1 Repository root

| Path | Purpose | Status |
|---|---|---|
| `index.tsx`, `App.tsx` (851 LOC) | SPA entry, provider stack, `MainLayout` with modal orchestration | Live. `App.tsx` is oversized |
| `components/` (76 files, 32.9k LOC) | **Legacy** UI. Large pages (`AgencyDetailPage` 3,696, `shared/MyAccountPage` 2,410, `shared/SubscriptionManagement` 2,302, `shared/PaymentWindow` 1,612), layout (`shared/Header`, `Sidebar`, `Footer`), shared widgets | Live; 76 importers in `src/`; 15 files have no importers |
| `config/` (7 files) | `mediaConfig.ts` (image helper, 111 importers), `paymentConfig`, `mapStyles`, `cadastreLayers`, gallery/city image seeds, `legacyCloudinary` | Live; belongs in `src/shared` and `src/infrastructure` |
| `constants.ts` + `constants/` | `constants.ts` is `export * from './constants/icons'` (136 importers). `constants/` holds icons (1,044 LOC), phone codes, countries | Live. `constants/index.ts` is shadowed by `constants.ts` and therefore dead |
| `context/` | `AppContext.tsx` (823 LOC, 111 importers), `AlertContext.tsx` | Live, central, overloaded (see the audit) |
| `hooks/` | `usePromotions.ts` | **Dead** (0 importers) |
| `services/` (6 files, 3.4k LOC) | `apiService.ts` (2,570 LOC, `@deprecated`, own HTTP stack), `socketService.ts`, `geminiService.ts`, `osmService.ts`, `propertyService.ts`, `notificationService.ts` | Live, legacy |
| `utils/` (12 files) | `currency`, `balkanLocations`, `slug`, `api.ts` (a 4th HTTP helper), … | Live. `cityData.ts` and `location.ts` are 0 bytes; `e2eEncryption.ts` is unused |
| `types.ts` (976 LOC) | Legacy domain types. Redefines 37 names that also exist in `src/shared/types` | Live (174 importers) |
| `src/` | The current app: features, shared, app shell (see 2.2) | Live |
| `backend/` | Express API (see section 4) | Live |
| `functions/` | Cloudflare Pages Functions: OG/SEO HTML for detail pages, market pages for crawlers, sitemap/CSV proxies, `assets/_middleware.ts` | Live in production |
| `public/` | `_headers`, `_redirects` (comment only), `manifest.json`, `sw-push.js`, `sw-safari-fix.js`, icons | Live |
| `scripts/` | `prerender.mjs` (runs after every build), icon/splash/illustration generators, `sync-place-catalog.mjs` | Live |
| `e2e/` | 9 Playwright specs (73 tests) | Not run in CI |
| `docker/` | `nginx/nginx.conf` for `docker-compose.prod.yml` | Alternative deploy path |
| `Dockerfile` | Single image: builds the SPA and the API; Express serves both | Alternative deploy path |
| `docker-compose.yml` / `.prod.yml` | Local stack (mongo + backend + node frontend) and nginx + backend + mongo | Local maps port 5173, but Vite listens on 3000 |
| `.github/workflows/` | `ci.yml` (type-check, builds, audit; **no tests**), `deploy.yml` (Cloudflare Pages) | Live |
| `playwright-report/index.html` | **Committed test output**, even though `.gitignore` lists it | Generated file in git |
| `merge-translations.js`, `sync-subscriptions.sh`, `run-tests.sh` | Maintenance scripts. `run-tests.sh` calls `test:counters` and `test:integration`, which don't exist | Partly broken |
| `*.md` at root | `ARCHITECTURE.md` (current), `CLAUDE.md` (current), plus older reports (`FEATURE_REVIEW`, `AUTH_SYSTEM_IMPROVEMENTS`, `ADSENSE_AUDIT`, …) | Mixed |

**Is there a `.next` directory?** No. There is no `.next` within the repo, no `next` dependency and no `from 'next…'` import. Any earlier references were left over from another project and are gone.

### 2.2 `src/`

| Path | Files / LOC | Purpose |
|---|---|---|
| `src/app/` | 40 / 3.7k | Shell: `router/` (paths, routes, guards, LanguageGate), `providers/QueryProvider`, `config/queryClient`, `store/` (Zustand `uiStore`, `filterStore`), `navigation/`, `components/` (ErrorBoundary, QueryErrorBoundary, PageStage) |
| `src/features/` | 46 folders, 1,736 files, 218k LOC, 248 co-located tests | Feature slices (table in [FILE_MIGRATION_MAP.md](FILE_MIGRATION_MAP.md)). Largest: `developments` 579 files, `map` 231, `admin` 130, `business-directory` 103 |
| `src/shared/` | 164 / 17.5k | `api/` (canonical `httpClient`, token, CSRF, payload encryption), `types/`, `query/queryKeys.ts`, `components/`, `utils/`, `geo/`, `map/`, `search/`, `property/`, `z360/`, `hooks/` |
| `src/components/` | 82 / 18.2k | `ui/` primitives (44), `property/` (14, feature code), `map/`, `seo/` (`SEO.tsx`, schemas) |
| `src/domain/`, `src/data/` | 66 / 5.3k | Abandoned clean-architecture layer: entities, repositories, use cases, a second `httpClient`, 8 `*ApiClient` classes. About 10 importers outside these two folders |
| `src/lib/` | 2 | `sentry.ts`, `utils.ts` (`cn`) |
| `src/hooks/`, `src/utils/`, `src/context/`, `src/types/` | 14 | Leftovers: one context (`HighlightedPropertiesContext`), a second logger, `languageRouting`, `security`, `perfMode`, `.d.ts` shims |
| `src/i18n/` | 10 locales × namespaces | `locales/{lang}/{ns}.json`. `TranslationContext.tsx` has no provider mounted |
| `src/tests/` | 143 tests | Flat, cross-cutting test bucket; also imports `@/backend/...` and `@/functions/...` |

### 2.3 Why frontend code exists both inside and outside `src/`

**Verified.** The root folders hold the original app. A migration into `src/features` and `src/shared` was started and never finished. The evidence:

- `services/apiService.ts` and `types.ts` begin with `@deprecated … import from feature modules / '@/src/shared/types'`.
- `constants.ts` is described as a "re-export for backwards compatibility".
- The repository `CLAUDE.md` tells new code to go into `src/features` and `src/components`.
- `vite.config.ts` maps `@/components`, `@/utils`, `@/context`, `@/constants` and `@/config` to the root (comment: "Folders at root level (most utils, context, components are here)"), but `@/shared`, `@/features` and `@/app` to `src/`.

Git history cannot date this further: the clone is shallow and its earliest commits are bulk merges.

The two trees now depend on each other:

| Direction | Import statements |
|---|---|
| `src/` → root | `types.ts` 148, `constants.ts` 136, `components/` 113, `config/` 110, `utils/` 87, `context/` 71, `services/` 56 |
| root `components/` → `src/features` | 48 |
| `context/` → `src/app` | 4 |

## 3. Frontend runtime

### 3.1 Initialization (`index.tsx`)

Steps, in order:

1. Polyfill and `src/index.css`.
2. `initSentry` on idle.
3. `pruneExpiredFormDrafts`.
4. `suppressConsoleLogs`.
5. `initSecurity` (also imported again by `App.tsx`).
6. `installAdsenseDebug`, `initPerfMode`, `initPressFeedback`, `installCdnImageFallback`.
7. On the home path, prefetch showcase cities into the Query cache.
8. `createRoot(<App/>)`. StrictMode is on in development only.
9. Stale-chunk recovery listeners.
10. Service worker registration via `virtual:pwa-register` (`registerType: 'prompt'`).

### 3.2 Provider stack (`App.tsx:826-845`)

```
HelmetProvider
└ QueryProvider (src/app/providers)
  └ AppProvider (context/AppContext)      ← auth user, properties, saved*, conversations, modals, socket
    └ AlertProvider (context/AlertContext)
      └ NotificationProvider, ConfirmationProvider (src/shared/hooks)
        └ AnimationProvider (src/components/ui/Animations)
          └ ListingIngestProgressProvider (features/listing-sources)
            └ RouterProvider(router = createAppRouter(<AppShell/>))
```

### 3.3 Routing (`src/app/router/`)

- `routes.tsx` uses `createBrowserRouter`.
  - `/` renders `LanguageRedirect`, which sends the user to `/${detectPreferredLanguage()}`.
  - `/:lang` renders `LanguageGate`, which validates the language, activates i18n, and redirects unprefixed paths. About 75 page routes sit under it.
- Supported languages: `en, sq, bs, bg, hr, el, mk, me, ro, sr`.
- `paths.ts` builds paths without the language prefix. `navigation.ts` (`navigate`, `goBack`) adds the prefix.
- All 43 page imports are `lazy()`. Five use `lazyWithRetry`.

Route groups:

| Group | Routes | Protection |
|---|---|---|
| Public | home, search, rentals, villas, `property/:id`, explore-cities, market pages (sale/rent × country/city), property-prices, agents, agencies, business-directory, developments, blog, guides, valuation, calculators, legal, contact, … | none |
| Signed in | `agency-dashboard(/:section)`, `dashboard/developments/*` | `SignedInRoute` |
| Admin | `admin(/:section)` | `AdminRoute` (ADMIN or SUPER_ADMIN, `routeElements.tsx:251`) |
| Signed out | login, register | `SignedOutRoute` |
| Private, but checked **inside the page** | saved-searches, saved-properties, inbox, `account(/:tab)`, create-listing, create-rental, `edit-listing/:id` | noindex only |
| Unclear | `analytics` | no guard and no noindex |

SEO is handled in four places:

- `react-helmet-async` and `src/components/seo/SEO.tsx` (used by 29 pages).
- `scripts/prerender.mjs` writes `dist/{lang}/{path}/index.html` for 26 static pages × 10 languages, plus `sitemap.xml`.
- `functions/` renders head and body for crawlers on detail pages (`property/[id]`, `blog/[slug]`, `agents`, `agencies`, `business-directory`, `developments`, plus market pages).
- `backend/src/routes/sitemapRoutes.ts` serves the listing sitemap, which `functions/sitemap-listings.xml.ts` proxies.

### 3.4 How the frontend talks to the backend

| Channel | Where | Notes |
|---|---|---|
| `src/shared/api/httpClient.ts` (`apiRequest`, `uploadRequest`, `blobRequest`) | 82 importers of `src/shared/api` | Canonical. In-memory access token, 401 → refresh rotation (httpOnly cookie), CSRF double-submit, payload encryption, `session-expired` event |
| `services/apiService.ts` | 51 importers | Legacy. Its own `getApiUrl` and its own `apiRequest` with retry |
| `src/data/api/httpClient.ts` + 8 `*ApiClient` | ~10 importers | Third stack |
| Raw `fetch` | 125 calls in 56 files; about 85 call our own API | Skips refresh and CSRF unless headers are added by hand |
| Socket.IO | `services/socketService.ts` (singleton, 7 importers) and `src/shared/hooks/useSocket.ts` (listing-sources only) | Two clients |
| Dev proxy | `vite.config.ts`: `/api` and `/socket.io` go to `VITE_API_URL` or `http://localhost:5001`, in development mode only | |

### 3.5 State

| Kind | Mechanism | Main locations |
|---|---|---|
| Server state | TanStack Query (136 files) | Key factories in `src/shared/query/queryKeys.ts` (25), plus 28 other factories in features |
| Global client state | `context/AppContext.tsx` (`useReducer`, 52 actions) | Also holds server data: properties, saved homes and searches, conversations |
| Global client state | Zustand: `uiStore` (persisted, only `isSearchListCollapsed` saved), `filterStore` (dead), `hintsStore`, `sectionNavStore`, `announcementStore`, `pageSpinnerStore` | `src/app/store`, features |
| Feedback | `AlertContext`, `useNotification`, `useConfirmation`, AppContext `alertDialog` | Four overlapping mechanisms |

## 4. Backend runtime (`backend/src/server.ts`, 549 LOC)

### 4.1 Startup order

1. Load env twice (`config/loadEnv`, then `dotenv` for `.env.<env>` and `.env`).
2. `initSentry`, `validateEnvironment`, `initializeKeyPair` (RSA keys for payload encryption).
3. CORS, Sentry, HTTP server, Socket.IO (`setupChatSocket`, `setupPropertySocket`).
4. `connectDB()`, not awaited.
   - In dev it can fall back to an in-memory MongoDB.
   - On failure it logs and **keeps serving without a database**.
   - It installs a global `toJSON` that turns `_id` into an obfuscated `id`.
5. Workers and jobs start **before** the DB connects and before `listen`: reconciliation (behind a flag), subscription expiration, promotion refresh, trial management, city market data, monthly reset, and push setup.
6. `applySecurityMiddleware(app)`: HTTPS, requestId, CSP nonce, helmet, hpp, `mongoSanitization`, `xssSanitizer`, securityLogger.
7. `express.json` (10 MB), urlencoded, cookies, morgan in dev, compression, `encryptResponse`.
8. Swagger (not in production), `/health`, and `sitemapRoutes` mounted at `/`.
9. On `/api`: `generalRateLimiter`, `csrfCookie`, `csrfValidation`, `xssSanitizer` (a second time), `apiCache`.
10. 64 `app.use` mounts covering 65 route files (full table in [ARCHITECTURE_AUDIT.md](ARCHITECTURE_AUDIT.md#b-backend)).
11. OG bot middleware, SPA static files and catch-all (combined Docker image only).
12. Sentry error handler, `uploadErrorHandler`, inline generic error handler.
13. `listen`, then `startCronJobs()` (`cron/index.ts`, 25 schedules).

There is no graceful shutdown: no SIGTERM handling, and `stopCronJobs` is never called.

### 4.2 Layers

```
routes/ (65)  →  controllers/ (91)  →  services/ (222)  →  models/ (75 Mongoose models)
      ↘ some routes query models inline (adminRoutes, productRoutes, articleRoutes, newsRoutes, …)
middleware/ (17): auth, adminAuth, csrf, security, rateLimiter, developmentAuth, agencyDashboardAuth, …
utils/ (44): logger (190 importers), validateParams, idObfuscation, jwt, withOptionalTransaction, …
jobs/ (13) · workers/ (8) · cron/index.ts · sockets/ (chat, property) · config/ (20) · scripts/ (50) · seeds/
```

No model sets an explicit `collection` name. Collection names come from the model names (Mongoose pluralizes them), so **model names, not file paths, decide the collection**.

## 5. Builds and environments

| | Development | Staging | Production |
|---|---|---|---|
| Frontend command | `npm run dev` (Vite :3000, proxy to :5001) | `vite --mode staging` / `build:staging` → `dist-staging` | `npm run build` = `vite build --mode production` + `scripts/prerender.mjs dist` |
| Frontend specifics | StrictMode, console on | | Console stripped, `manualChunks` (~25 vendor/i18n chunks), PWA `generateSW` (250 precache entries, 7.8 MB) |
| Backend command | `nodemon ts-node src/server.ts` | `NODE_ENV=staging` | `tsc` → `dist/`, then `node dist/server.js` |
| Backend specifics | In-memory Mongo fallback, Swagger on | Swagger on, **test endpoints open** (`activate-test-pro`) | Swagger off, token fingerprint checked |
| Env files | `.env.example` (frontend: `VITE_*`), `backend/.env.example` | | `.env.production` (required by `docker-compose.prod.yml`, not in repo) |

Some variables are used in code or CI but missing from `.env.example`: `VITE_WS_URL`, `VITE_GOOGLE_MAPS_MAP_ID`, `VITE_SENTRY_DSN`, `VITE_RELEASE_VERSION`.

## 6. Deployment: how Cloudflare and Docker interact

There are three deployment descriptions in the repo. Only the first is automated.

1. **Cloudflare Pages (production frontend).**
   - `.github/workflows/deploy.yml` runs on push to `main`: it builds and prerenders, checks `VITE_GOOGLE_MAPS_KEY`, then runs `wrangler pages deploy dist --project-name=balkanestateai` (preview, then main), then notifies Slack.
   - Pages Functions in `functions/` run at the edge. They call `https://api.balkanestateai.com/api`, which is hard-coded in `functions/_og-utils.ts:106`.
   - `functions/assets/_middleware.ts` turns SPA fallbacks for missing hashed assets into real 404s.
2. **Backend.** CI builds it but never deploys it ("deploy separately to Railway/Render"). The backend is served at `api.balkanestateai.com`. Given the Dockerfiles, it most likely runs from `backend/Dockerfile` or the root `Dockerfile` on a VPS (**assumption**: nothing in the repo shows the actual host).
3. **Self-hosted alternatives.**
   - Root `Dockerfile`: one image in which Express serves `/api` and the SPA (with OG injection for bots, `server.ts` ~L432–487).
   - `docker-compose.prod.yml`: nginx serves `./dist` and proxies `/api`, `/socket.io` and the sitemap to the backend, with mongo:7.

**Consequence for the migration.** SEO and link previews depend on two copies of the same logic: the Express OG middleware (Docker path) and `functions/` (Cloudflare path). Both read the public API, so **the API's response shapes are a contract with `functions/`**, not just with the SPA.

## 7. Existing documentation status

| Document | Status |
|---|---|
| `ARCHITECTURE.md` | **Current.** Feature behaviour reference. One stale line: the overview diagram still shows Cloudinary |
| `CLAUDE.md` | Current working rules. Its claim of "TypeScript strict" is not true for the frontend `tsconfig.json` |
| `docs/architecture/ARCHITECTURAL_REVIEW.md`, `BACKEND_ARCHITECTURE.md`, `FOLDER_STRUCTURE.md`, `FRONTEND_ARCHITECTURE.md`, `REFACTORING_PLAN.md` | **Superseded.** They describe the `src/domain` / `src/data` / `src/presentation` plan that was abandoned (`src/presentation` doesn't exist). Each now carries a banner pointing here |
| `backend/CLAUDE.md` | Generic React guidance; not about the backend |
| `TESTING.md` | Covers only the subscription-counter tests, which never run (`backend/src/tests` is outside jest's `testMatch`) |
| `docs/TECH_STACK_AND_HOSTING.md` | Stale ("Vercel + Railway") |
