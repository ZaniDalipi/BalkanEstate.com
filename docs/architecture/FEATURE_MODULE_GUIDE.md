# Feature Module Guide

> How to build or migrate a feature in BalkanEstateAI, written from the Phase 2 pilot.
> **Reference implementation:** the blog: `src/features/blog/` (frontend) and `backend/src/modules/content/` (backend).
> Rules: [DEPENDENCY_RULES.md](DEPENDENCY_RULES.md). What was done and why: [PILOT_IMPLEMENTATION.md](PILOT_IMPLEMENTATION.md).

## 1. Frontend feature (`src/features/<feature>/`)

```text
src/features/blog/
├── index.ts                 # public API for other features (hooks, API functions, types) — re-exports only, no pages
├── BlogPage.page.ts         # one lazy entry per routed page: `export { default } from './presentation/pages/…'`
├── ArticleManager.page.ts   # (a lazily loaded component that is not a page gets `<X>.lazy.ts`)
├── domain/                  # pure rules + types: no React, no fetch, no i18n instance
│   ├── article.ts           #   types, category list, country flags
│   ├── articleQuery.ts      #   list query string, related articles, view key
│   ├── articleContent.ts    #   HTML-page detection, sanitiser policy
│   ├── articleDates.ts      #   date labels, "updated" rule
│   └── articleSharing.ts    #   share links, canonical URL
├── data/                    # talks to the API through src/infrastructure/api/httpClient only
│   ├── articlesApi.ts       #   one function per endpoint
│   ├── adminArticlesApi.ts
│   └── articleKeys.ts       #   every TanStack Query key of the feature
├── presentation/
│   ├── pages/               #   routed screens; compose components + hooks
│   ├── components/          #   UI pieces (`article/` groups the article page's parts)
│   ├── hooks/               #   queries, mutations and stateful flows
│   └── admin/               #   the feature's admin screens (mounted by features/admin)
└── tests/                   # characterization, domain, data and flow tests
```

### Rules of thumb
- **Start with characterization tests** for what users see and which requests go out, against the *old* code. Keep them green through the move. Change one only for an intended behaviour change, and say so in the test.
- **Create only the folders you need.** A simple feature may have just `data/`, `presentation/` and `index.ts`. Add `domain/` when there are rules worth testing without React; the blog has 6 such files.
- **No `dto/`, `mappers/` or repository interfaces unless the API shape differs from what the UI uses.** The blog's API types *are* its domain types, so it has none.
- **Query keys live in `data/<feature>Keys.ts`.** When migrating, keep the existing key shapes so the cache and invalidations don't change.
- **Errors:** read `statusCode` from httpClient errors (see `presentation/hooks/retryPolicy.ts`); never match on message text.
- **State:** server data in TanStack Query; filters and page state in a `use<Feature>Filters` hook (`useState`); URL for page and ids; Zustand only for state shared across pages (the blog needs none).
- **Pages stay small:** split along real seams (hero, filter bar, results, header, body, SEO head), not to hit a line count.
- **Other features** import `@/src/features/<feature>` (the index) or a `*.page` / `*.lazy` entry, nothing deeper. `npm run check:boundaries` and `npm run lint` enforce this for every feature. Tests may import a feature's internals; `functions/` and `scripts/` import pure files by path (they run without Vite).
- **The index is curated and re-exports only** ([ADR-0006](decisions/ADR-0006-curated-public-entries.md)): list each name other code uses (`export { x } from './…'`), no `export *`, no code with side effects. The build marks every feature `index.ts` side-effect free, so an importer's chunk only gets the modules it uses. When another feature needs something new, add that one export.
- **Inside a feature, never import its own index**: import the file directly (avoids cycles).
- **Lazy loading:** the router and `routePreload.ts` import the same `*.page` file, so preloading warms the same chunk. The chunk keeps the component's name (`vite.config.ts` drops the `.page`/`.lazy` suffix). A `manualChunks` rule that matches a page by path must also match its entry file (see the legal pages).

## 2. Backend module (`backend/src/modules/<module>/`)

See [BACKEND_MODULE_GUIDE.md](BACKEND_MODULE_GUIDE.md).

## 3. Migration checklist (one PR per batch)
1. Tier A (done for every feature in P3-B2): curated `index.ts` and `*.page.ts` / `*.lazy.ts` entries; callers point at them.
2. Write characterization and contract tests; run them twice (look for nondeterminism).
3. Move pure rules to `domain/`, with unit tests.
4. Move API and DB access to `data/` or `infrastructure/`.
5. Move UI and HTTP into `presentation/`; split oversized pages along seams.
6. Update integration points (router, preload, other features, server, cron, admin).
7. Delete old files once `grep` shows no importers.
8. Add the module to `MODULES` in `scripts/check-boundaries.mjs` (layer rules) and its folder to `MIGRATED` in `eslint.config.mjs`; run `npm run check:boundaries` and `npm run lint`.
9. Run: frontend `tsc` (error set unchanged or smaller), `vitest`, backend `tsc` + `jest`, `npm run build` (compare chunk sizes and prerender counts), Playwright.
10. Update `MIGRATION_PROGRESS.md`.
