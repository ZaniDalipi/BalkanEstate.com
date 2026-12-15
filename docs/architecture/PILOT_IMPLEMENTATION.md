# Pilot Implementation (Phase 2): Blog & News

> Phase 2 deliverable. Describes what was **actually built**, not the plan.
> Reference for later migrations: [FEATURE_MODULE_GUIDE.md](FEATURE_MODULE_GUIDE.md). Rules: [DEPENDENCY_RULES.md](DEPENDENCY_RULES.md).
> Branch `refactor/modular-architecture`; local commits only, nothing pushed or deployed.

## 1. Scope

The pilot chosen in Phase 1 ([PILOT_FEATURE_PROPOSAL.md](PILOT_FEATURE_PROPOSAL.md)) covers:
- the public blog (`/blog`, `/blog/:slug`)
- the admin article manager
- the home page's news strip
- backend `/api/articles*`, `/api/news*`, `/api/admin/articles*`, `/api/admin/news*`
- the scheduled news fetch and cleanup

URLs, API paths, response bodies, query keys, translation keys, SEO tags, model and collection names, and deployment config are **unchanged**.

## 2. Before and after

### Frontend

```mermaid
flowchart LR
  subgraph Before
    R1[router] -->|deep import| BP1[blog/components/BlogPage 279]
    BP1 --> AP1[blog/components/ArticlePage 586]
    BP1 & AP1 & BF1[BlogFilters] -->|raw fetch ×6| API1[(API)]
    H1[home/NewsSection] -->|deep import| UA1[blog/hooks/useArticles]
    H2[home/useRealEstateNews] -->|raw fetch| API1
    AD1[admin/ArticleManager + Form] -->|raw fetch ×7, manual token| API1
  end
```

```mermaid
flowchart LR
  subgraph After
    R2[router + routePreload] --> PE[blog/BlogPage.page.ts]
    AD2[admin/AdminDashboard] --> PE2[blog/ArticleManager.page.ts]
    H3[home] --> IDX[blog/index.ts]
    PE & PE2 & IDX --> PRES[presentation/ pages · components · hooks · admin]
    PRES --> DATA[data/ articlesApi · adminArticlesApi · articleKeys]
    PRES --> DOM[domain/ pure rules + types]
    DATA --> DOM
    DATA --> HTTP[src/shared/api/httpClient]
    HTTP --> API2[(API)]
  end
```

### Backend

```mermaid
flowchart LR
  subgraph Before
    S1[server.ts] --> AR[routes/articleRoutes 158: inline queries]
    S1 --> NR[routes/newsRoutes 60: inline queries]
    ADM[routes/adminRoutes 1565] -->|11 inline handlers| M1[(Article, News)]
    CRON1[cron] --> NS[services/newsService 385]
    AR & NR --> M1
    NS --> M1
  end
```

```mermaid
flowchart LR
  subgraph After
    S2[server.ts] --> IX[modules/content/index.ts]
    ADM2[routes/adminRoutes 1276] -->|router.use| IX
    CRON2[cron] --> IX
    IX --> P[presentation: routes + thin controllers]
    P --> A[application: articleService · newsService · newsIngestion]
    A --> D[domain: articleRules · newsRules · newsCover]
    A --> I[infrastructure: repositories · newsFeeds · mediaGateway]
    I --> D
    I --> M2[(models/Article, models/News)]
    P --> SH[shared/http: AppError · handle]
  end
```

## 3. New directory structure

```text
src/features/blog/
├── index.ts                      public API: useArticles, fetchLatestNews, articleKeys, types, ARTICLE_CATEGORIES
├── BlogPage.page.ts              lazy entry (router, routePreload)
├── ArticleManager.page.ts        lazy entry (admin dashboard)
├── domain/
│   ├── article.ts                types (moved from types/article.types.ts), categories, flags
│   ├── articleQuery.ts           list query string, related articles, view key
│   ├── articleContent.ts         full-HTML-page detection, sanitiser policy
│   ├── articleDates.ts           date/time labels, "updated" rule
│   └── articleSharing.ts         share links, canonical URL
├── data/
│   ├── articlesApi.ts            public endpoints + /news
│   ├── adminArticlesApi.ts       admin endpoints + image upload
│   └── articleKeys.ts            all query keys (public keys unchanged)
├── presentation/
│   ├── pages/BlogPage.tsx (105) · ArticlePage.tsx (178)
│   ├── components/ BlogHero · ActiveFiltersBar · ArticleResults · BlogFilters · ArticleCard · categoryStyles
│   │   └── article/ ArticleHeader · ArticleBody · ArticleSeo · ShareButtons · HtmlPageRenderer · ArticleSkeleton
│   ├── hooks/ useArticles · useArticle · useArticleFacets · useArticleView · useBlogFilters ·
│   │          useReadingProgress · useAdminArticles · retryPolicy
│   └── admin/ ArticleManager · ArticleManagerForm   (moved from features/admin)
└── tests/ blog.characterization.test.tsx · domain.test.ts · articleForm.test.tsx

backend/src/modules/content/
├── index.ts                      articleRouter, newsRouter, adminContentRouter, fetchAndStoreNews, cleanupOldNews
├── domain/        articleRules.ts · newsRules.ts · newsCover.ts (moved)
├── application/   articleService.ts · newsService.ts · newsIngestion.ts
├── infrastructure/ articleRepository.ts · newsRepository.ts · newsFeeds.ts · mediaGateway.ts
├── presentation/  articleController.ts · newsController.ts · contentRoutes.ts
└── __tests__/     content.contract.test.ts (+ snapshots) · articleRules · newsRules · newsCover (moved)

backend/src/shared/http/  AppError.ts · handle.ts · index.ts
scripts/check-boundaries.mjs
e2e/blog.spec.ts
```

Folders from the requested template that were **not** created, because they would have been empty or ceremonial:
- frontend: `domain/models|repositories|usecases`, `data/dto|mappers|repositories`, `presentation/queries|stores`. API types equal domain types, and no Zustand store is needed.
- backend: `domain/entities`, `application/ports|dto`, `infrastructure/mappers`, `presentation/validators`. Validation is pure domain functions; there's one repository implementation and no mapping.

## 4. Files

| | Files |
|---|---|
| **Moved** (git rename) | `blog/types/article.types.ts → blog/domain/article.ts`; `blog/components/{ArticleCard,BlogFilters} → blog/presentation/components/`; `admin/components/ArticleManager{,Form}.tsx → blog/presentation/admin/`; `backend/src/services/news/newsCover.ts → modules/content/domain/`; `backend/src/__tests__/news-cover.test.ts → modules/content/__tests__/newsCover.test.ts` |
| **Rewritten in place** (git shows delete + add) | `BlogPage.tsx`, `ArticlePage.tsx` (now in `presentation/pages/`), `useArticles.ts`, `useArticle.ts` (now in `presentation/hooks/`) |
| **Added** | 35 frontend and 21 backend files, counting tests, the contract snapshot and the 4 rewritten files (listed in §3); plus `scripts/check-boundaries.mjs` and `e2e/blog.spec.ts` |
| **Modified integration points** | `src/app/router/routes.tsx`, `src/app/navigation/routePreload.ts`, `src/features/admin/components/AdminDashboard.tsx`, `src/features/home/components/NewsSection.tsx`, `src/features/home/hooks/useRealEstateNews.ts`, `src/shared/api/httpClient.ts` (optional `signal`), `backend/src/server.ts`, `backend/src/cron/index.ts`, `backend/src/routes/adminRoutes.ts` (1,565 → 1,276 lines), `package.json` (`check:boundaries` script), `CLAUDE.md` |
| **Removed** (after a grep showed no remaining importers) | `backend/src/routes/articleRoutes.ts`, `backend/src/routes/newsRoutes.ts`, `backend/src/services/newsService.ts`, folders `src/features/blog/{components,hooks,types}` |

In total: 76 files changed, +3,976 / −2,072 lines (code and tests, excluding docs).

## 5. Architectural improvements

| Before | After |
|---|---|
| 13 raw `fetch` calls to our API in the pilot scope (blog 6, admin manager and form 7) plus 1 in home news | 0. Everything goes through `apiRequest`/`uploadRequest` (token refresh, CSRF, one base URL) |
| DB queries in route files (`articleRoutes`, `newsRoutes`, 11 handlers in `adminRoutes`) | Only `infrastructure/*Repository.ts` touches models; controllers are 1–3 lines |
| Business rules untestable (inline in handlers and components) | 6 frontend + 3 backend domain files with **no framework imports**, covered by 38 unit tests |
| `COUNTRY_FLAGS` ×3, `CATEGORY_COLORS` ×2, HTML-page detection ×2, news type ×2 | One copy each |
| `ArticlePage` 586 lines, `BlogPage` 279 | 178 and 105; seams extracted (header, body, SEO, share, results, filters, hero) |
| Admin manager: `useState` + `useEffect` fetching, no cache | TanStack Query list + mutations; saves also refresh the public lists |
| Cross-feature deep imports (`home → blog/hooks`, `router → blog/components`) | Public `index.ts` and `*.page.ts` entries, enforced by `npm run check:boundaries` |
| Per-handler `try/catch` with hand-written 500s | `handle()` + `AppError` (same bodies) |

## 6. Technical decisions

1. **Feature name stays `blog`; backend module named `content`.** This limits churn. Merging guides and legal into a `content` feature is Phase 3 work.
2. **Page entries (`*.page.ts`), not page exports from `index.ts`.** A dynamic import of the index would put every page in one chunk. Measured: the BlogPage chunk went 41.2 → 40.1 kB; the AdminDashboard chunk is unchanged (609.0 → 608.5 kB).
3. **No repository interfaces or use-case classes.** There's one implementation, and the tests use a real in-memory MongoDB. Services are plain objects of functions.
4. **`handle()` instead of a global error middleware.** It reproduces each endpoint's existing 500 message (and `error: String(err)` on the 4 admin endpoints that had it), so the contract tests pass byte for byte.
5. **Validation as pure domain functions, not express-validator chains.** The old rules normalise rather than reject (unknown category → "guide"); validator chains would have changed the 400 responses.
6. **The admin article UI moved into the blog feature.** The feature owns its content workflow; `features/admin` only mounts it.
7. **Models stay in `backend/src/models/`.** Only the module's repositories import `Article`/`News`.
8. **The boundary check is a repo script**, not ESLint (no new dependency; decision D6).
9. **Backend tests live in `__tests__/`** because jest's `testMatch` only finds that folder name.

## 7. Behaviour changes (all intended, all tested)

| # | Change | Why |
|---|---|---|
| C1 | **Blog views are now counted.** `POST /articles/:slug/view` was sent with raw `fetch` and no CSRF header, so the API always answered 403 and no view was ever counted. `apiRequest` sends the header. **Verified end to end:** `e2e/blog.spec.ts` sees `viewCount` go 0 → 1, and stay 1 on reload. | Bug found during the migration. Note that view counts on production articles will start rising once deployed |
| C2 | **4xx responses are not retried.** The old hook looked for "(4" in the error text, which a server message hides, so 400s were retried twice. It now uses `statusCode`. | Bug; test updated with a comment |
| C3 | **Admin saves refresh the public blog cache** (`['articles']`, `['article']`). | Readers no longer see a stale list for up to 5 minutes in the same tab |
| C4 | **`POST /api/admin/news/cleanup` without a body** uses the 3-month default instead of failing with 500. | `req.body` is undefined in Express 5 without a body |
| C5 | List filters accept **strings only** (`?country[]=…` arrays and objects are ignored). | Hardening (rule B8); no client sends arrays |

## 8. Test and build results

Compared with [BASELINE_VALIDATION.md](BASELINE_VALIDATION.md):

| Check | Phase 1 baseline | Phase 2 | New regressions |
|---|---|---|---|
| Frontend `tsc` (frontend files) | 65 errors | 65 errors, **identical set** | none |
| Backend `tsc` | 0 | 0 | none |
| Vitest | 416/419 files, 3,115/3,118 tests | 419/422 files, 3,144/3,147 tests | none: same 2 failing files (pre-existing harness) |
| Jest (perf test excluded) | 161/169 suites, 1,651/1,731 tests | 164/172 suites, 1,695/1,775 tests, 5/5 snapshots | none: same 8 suites, same 80 tests (pre-existing, triaged) |
| New pilot tests | — | backend 21 contract + 23 unit; frontend 11 characterization + 15 domain/data + 3 form; e2e 2 | — |
| Frontend build | OK, 285 prerendered files, 152 sitemap URLs | OK, 285 files, 152 URLs; total JS 15,143.6 → 15,143.8 kB | none (home below-the-fold chunk +1.3 kB from the shared API helpers) |
| Backend build | OK | OK | none |
| E2E Chromium (seeded) | 88 passed / 7 failed / 33 skipped | 91 / 10 / 29 over 130 tests. Breakdown below | none |
| E2E mobile (seeded) | 89 / 4 / 35 | 91 / 4 / 35: the same 4 failures | none |
| Blog E2E (`e2e/blog.spec.ts`) | — | 2/2 on Chromium and mobile | — |
| `npm run check:boundaries` | — | OK (and catches 4 planted violations) | — |

How the 10 Chromium failures break down:
- **7** match the Phase 1 seeded baseline.
- **2** are the residence-explorer failures that appear in Phase 1 once developments are seeded (Phase 1 baseline row 9c).
- **1** was the new blog tag test, failing on its own ambiguous selector. It was fixed and re-run: 2/2 pass on both browsers. The full Chromium suite was not re-run after that one-line test fix.

### Not verified
- Docker image builds (no Docker daemon here).
- The Cloudflare Pages Functions at runtime. Their contract, `GET /api/articles/:slug`, is pinned by the contract snapshot, and the 9 vitest files importing `functions/` pass.
- Production-like CDN caching.
- A real Paysera, R2 or Gemini call (not touched by the pilot).

## 9. Remaining technical debt (pilot scope)
- `ArticleManagerForm.tsx` is still 879 lines (moved, network code replaced, not split). It should be split along its sections (meta, editor, cover, publishing) with a `useArticleForm` hook.
- `ArticleCard.tsx` (293 lines, tilt and glare animation) and `BlogFilters.tsx` are moved as they were.
- `ArticleHeader` and `ArticleCard` import the legacy `components/shared/UserAvatar`. It's a listed exception in the boundary check until the shared UI moves (Phase 3).
- Admin article endpoints still return `error: String(err)` on 500 for 4 endpoints. This was kept for contract parity; remove it in a later batch.
- Raw `_id` values are returned for articles and news (`.lean()`, audit S12). The SPA relies on `_id`, so changing this is an API change.
- `check:boundaries` doesn't run in CI yet (decision D7).

## 10. Lessons learned
1. **Characterization tests found two real bugs before any code moved** (C1 view counting, C2 retries). Write them first.
2. **Run every new test twice.** The contract snapshots were nondeterministic on the first try (random user avatars; tie order in facets).
3. **The shared test setup wipes the DB after every test** (H1): create fixtures in `beforeEach`.
4. **Lazy loading needs separate page entries**; a single public index would have merged chunks. Compare chunk sizes on every batch.
5. **Express 5 details matter:** `req.body` can be undefined, and `req.query` is rebuilt on each access.
6. **Keep quirks the UI depends on**, and document them in the domain code (PATCH clears `country` when omitted).
7. **The boundary script needs a negative test** (planted violations) to prove it works.

## 11. Recommended Phase 3 order
1. **Saved items** (saved homes and saved searches out of `AppContext`), using this template.
2. **Messaging** (merge `messaging` + `conversations`; one socket client).
3. **HTTP consolidation** of the remaining `services/apiService.ts` groups and raw `fetch` calls, domain by domain.
4. **Content consolidation:** rename `blog` → `content`, with guides, legal and how-it-works.
5. **Session/auth** out of `AppContext`, then the root folder moves.
6. Then the larger clusters (agencies, billing, properties, map), each starting with characterization tests and a permission matrix where money or permissions are involved.

Fix test-harness issues H1 and H2 and add the boundary check to CI early in Phase 3 (decisions D7, D9).
