# Pilot Feature Proposal (Phase 2)

> Phase 1 deliverable. **Recommendation: Blog & News (`content` module).** This needs your approval before Phase 2 starts.

## 1. Candidates compared

| Criterion | **Blog & News** | Open houses | Saved items |
|---|---|---|---|
| Frontend files | 7 in `src/features/blog` (1,491 LOC) + `features/home/hooks/useRealEstateNews.ts` (214) + `features/admin/components/ArticleManager{,Form}.tsx` | 23 in `src/features/open-houses` (1,331 LOC) | 11 in `src/features/saved` (1,847 LOC) + `context/AppContext.tsx` slices |
| Backend files | `routes/articleRoutes.ts` (158), `routes/newsRoutes.ts` (60), admin news and article handlers inline in `routes/adminRoutes.ts` (:584–~880, 11 handlers), `services/newsService.ts` (385), `services/news/newsCover.ts`, `models/Article.ts`, `models/News.ts` | `routes/openHouseRoutes.ts` (34), `controllers/openHouseController.ts`, `services/openHouse/*` (4), `models/OpenHouse.ts`, `jobs/openHouseReminderJob.ts` | `routes/savedSearchRoutes.ts`, `favoriteRoutes.ts`, `savedCityRoutes.ts`, their controllers, `models/{SavedSearch,Favorite,SavedCity,PropertyAlert}.ts`, `jobs/propertyAlertsJob.ts` (1,154) |
| External dependencies | Google News RSS (`rss-parser`), Wikipedia summary API (frontend), R2 uploads (admin images) | Email (reminders), ICS export | Email (alerts) |
| Business criticality | Low (content), but SEO-visible | Medium (agents use it for viewings) | **High** (core retention: saved homes, alerts) |
| Existing tests | Frontend 0; backend 1 (`__tests__/news-cover.test.ts`) | Frontend 3, backend 4 | Frontend 0 dedicated; backend partial |
| Migration complexity | Low–Medium | Low | Medium–High (AppContext, auth bootstrap) |
| Cross-feature coupling | Admin (article manager), home (news strip), `functions/_og-utils.ts:749` reads `/api/articles/:slug` | listing-events, auctions, properties, property-details | properties, search, AppContext (111 importers), alerts job |
| Problems it fixes | Raw `fetch` (7 calls) → `httpClient`; 6 literal query keys; DB queries inline in route files (backend B1); admin god-route extraction; a contract consumed by Cloudflare | Little: it already matches the target | Duplicated server state in AppContext (audit A2): the highest-value fix |
| Representativeness | Full-stack: frontend feature + backend module + admin + edge contract | Frontend + backend, but no "before" problems | Frontend-heavy; risky as a first move |

## 2. Recommendation and reasons

**Blog & News**, delivered as frontend feature `content/blog` (kept at `src/features/blog` for now; see §4) and backend module `backend/src/modules/content`.

- It exercises **every rule** in [DEPENDENCY_RULES.md](DEPENDENCY_RULES.md) on a small surface:
  - F4: raw fetch → `httpClient`
  - F6: key factory
  - F1: public `index.ts`
  - B1/B2: inline route handlers → controller/service
  - B7: validation
  - B8: regex escaping on the search parameter
  - the admin composition rule (§4 of the rules)
- It is the cheapest way to prove the **API contract test** pattern, because a non-SPA consumer (`functions/_og-utils.ts`) depends on `/api/articles/:slug`.
- Low business risk. A regression is visible (blog pages) but not money-related.
- Open houses would teach little. Saved items is the right **second** migration (Phase 3, batch 1), once the pilot pattern is proven.

## 3. Pilot scope (Phase 2)

### Backend (`backend/src/modules/content/`)
| Current | Target | Change |
|---|---|---|
| `routes/articleRoutes.ts` inline handlers: `GET /`, `/categories`, `/countries`, `/tags`, `/:slug`, `POST /:slug/view` | `content.routes.ts` + `articles.controller.ts` + `articles.service.ts` | Move only; same paths and response bodies |
| `routes/adminRoutes.ts:584-880` handlers: `GET /news`, `POST /news/fetch`, `POST /news/cleanup`, `DELETE /news/:id`, `GET`+`POST /articles`, `GET`+`PATCH`+`DELETE /articles/:id`, `PATCH /articles/:id/publish`, `POST /articles/upload-image` | `admin-content.routes.ts` mounted by `adminRoutes` at the same paths, using `articles.service.ts` and `news.service.ts` | Same middleware (`protect`, `checkAdminRole`, `logAdminAction`) |
| `routes/newsRoutes.ts` | `news.controller.ts` + `news.service.ts` (from `services/newsService.ts`, `services/news/*`) | Old service paths keep a re-export shim |
| `models/Article.ts`, `models/News.ts` | Unchanged location; `modules/content/models.ts` re-exports them | Model names unchanged |
| Cron news fetch and cleanup (`cron/index.ts`) | Calls `modules/content` `newsJobs` | Schedule unchanged |
| — | `shared/http/{AppError,asyncHandler,errorMiddleware,validate}.ts` | First shared pieces, used only by this module for now |

### Frontend
| Current | Target |
|---|---|
| `features/blog/hooks/useArticles.ts`, `useArticle.ts` (raw fetch, literal keys) | `features/blog/api/{articlesApi.ts, articleKeys.ts, useArticles.ts, useArticle.ts}` via `httpClient` |
| `BlogPage.tsx` / `BlogFilters.tsx` inline `useQuery` for categories, countries, tags | `api/useArticleFacets.ts` |
| `ArticlePage.tsx:275` raw view-count POST | `api/articlesApi.recordView` (CSRF header through `httpClient`) |
| `features/home/hooks/useRealEstateNews.ts` (`/news` + Wikipedia) | `features/blog/api/newsApi.ts` + `useRealEstateNews` exported from `features/blog/index.ts`; home imports the public API |
| `features/admin/components/ArticleManager{,Form}.tsx` raw fetch (7) | `features/blog/api/adminArticlesApi.ts`; admin imports through `features/blog/index.ts` |
| — | `features/blog/index.ts` public API; router lazy imports through it |

### Out of scope
Renaming the URL `/blog`, changing article schema fields, `functions/` code, SEO markup, i18n keys.

## 4. Naming decision
The target name in [TARGET_ARCHITECTURE.md](TARGET_ARCHITECTURE.md) is `content`, which later also takes in guides and legal. For the pilot, **keep the folder `src/features/blog`**. That limits churn and proves the internal pattern first; the rename happens in Phase 3 along with guides and legal. The backend module is named `content` from the start, since it is new.

## 5. Acceptance criteria
1. `GET /api/articles`, `/categories`, `/countries`, `/tags`, `/:slug`, `POST /:slug/view`, `GET /api/news`, `/api/news/countries` and every `/api/admin/articles*` route return the **same status and JSON** as before. This is checked by new supertest contract tests that run against both old and new code, using fixtures from seeded `Article` and `News` documents.
2. `functions/_og-utils.ts` still renders a blog preview. A unit test calls its article branch against a stubbed fetch of the new response.
3. The blog list, article page, filters, home news strip and admin article manager work. New component tests cover the list → filter → open article flow and the admin create → publish flow, with `httpClient` mocked.
4. No raw `fetch` to our API remains in `features/blog`, `features/home/hooks/useRealEstateNews.ts` or `ArticleManager*` (grep check).
5. No literal `queryKey` remains in those files.
6. `modules/content` has no model import in controllers, and every route has a validator.
7. Backend `tsc` passes; frontend type errors are not above the baseline of 65; vitest and jest show no new failures compared with [BASELINE_VALIDATION.md](BASELINE_VALIDATION.md).
8. The prerender output for `/blog` is unchanged (diff `dist/en/blog/index.html` before and after).

## 6. Rollback
- Single PR, no data migration. Revert the PR.
- The old route files stay as re-export shims for one release, so a partial revert is also possible.

## 7. What becomes the reference
After review, the pilot's file layout, contract-test helper, `shared/http` pieces and `api/` conventions get written into `TARGET_ARCHITECTURE.md` §2.2 and §3.2 as "the template". Every later batch copies them.
