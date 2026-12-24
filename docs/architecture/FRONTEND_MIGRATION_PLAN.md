# Frontend Migration Plan (Phase 3)

> Phase 3 moves the whole frontend to the feature-module pattern of the blog pilot
> ([FEATURE_MODULE_GUIDE.md](FEATURE_MODULE_GUIDE.md)). The ledger is
> [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md); live status and numbers are in
> [MIGRATION_PROGRESS.md](MIGRATION_PROGRESS.md); decisions are in [decisions/](decisions/README.md).

## Scope and limits

**In scope:**
- every folder under `src/features/`;
- the legacy root folders (`components/`, `context/`, `services/`, `utils/`, `config/`, `constants*`, `types.ts`, `hooks/`);
- `src/shared`, `src/lib` and `src/app`;
- type-check, lint and CI gates.

**Not changed:**
- URLs and localized routes, SEO and prerendering, translation keys;
- backend code and API contracts, the database schema;
- Cloudflare functions behaviour, PWA and Docker;
- major dependency versions;
- no Next.js or SSR, no workspace restructuring.

## Method

1. **Tiers:** two tiers per feature ([ADR-0001](decisions/ADR-0001-two-tier-migration.md)).
2. **Tests first:** characterization tests come before any Tier B change. A test is changed only for an intended behaviour change, and that is recorded.
3. **Moves:** `scripts/move-module.mjs` does the moves (`git mv` plus rewriting every importer), so no shims are left behind. Shims are allowed only where `functions/` or `scripts/prerender.mjs` import a file; they are listed in the shim register.
4. **Commits:** one or more local commits per batch, each validated before the next. Nothing is pushed or deployed without the owner's go-ahead.

## Batches

| Batch | Content | Status |
|---|---|---|
| B1 | Foundations: tsconfig scope and 0 type errors, ESLint (scoped), `src/infrastructure/`, the second HTTP stack removed, CI gates, docs skeleton | **Done** |
| B2 | Tier A for all features: curated public APIs, page and lazy entries, deep-import codemod, dead files deleted, legacy files classified | **Done** (45 features; `onboarding` was dead and is deleted) |
| B3 | Standalone tools: calculators, valuation, room-styler, videos, comparison, guides, legal, hints, achievements | **Done** (one commit per feature; `achievements` stays its own feature: it is the awards API, unrelated to UI hints) |
| B4 | Engagement: saved (out of `AppContext`), notifications, inquiries + contact, open-houses, listing-events, auctions | **Done** (saved homes/searches live only in the query cache, seeded at sign-in; full E2E run: no new failure; details in MIGRATION_PROGRESS.md) |
| B5 | Participants: agencies, agents, agency-dashboard, business-directory, credentials, a new `account` feature | **Done**: B5a (business-directory), B5b (agencies, agents, agency-dashboard, credentials), B5c (the new `account` feature; its other tabs moved to seller, promotions, map and open-houses) |
| B6 | Core marketplace: properties (+ property-details, rental, comparison), seller, search + villas | **Done**: B6a properties, B6b property-details, B6c search, B6d rental + villas, B6e seller; full E2E after B6: no new failure |
| B7 | Advanced: developments, map, listing-sources (one socket client) | **Done**: B7a listing-sources (one socket client), B7b map, B7c developments |
| B8 | Critical: auth, billing (pricing + subscription + payments), messaging + conversations, analytics + view-stats, admin, promotions/promo, cities/market-pages, home | **Done**: B8a analytics, B8b payments/subscription/pricing, B8c messaging, B8d promotions + promo, B8e cities + market-pages, B8f home, B8g auth (`apiService` retired), B8h admin (+ B8h-3 splits); full E2E after B8: no new failure |
| B9 | Legacy roots emptied, final validation, remaining docs, `CLAUDE.md` | **Done** except moving the session and listing state out of `AppContext` (the file moved to `src/app/providers/`; its state split is the one open Phase 3 item, see MIGRATION_PROGRESS.md) |

## Checks per batch

A regression is anything worse than the previous batch.

**Every batch:**
- `npm run type-check`: 0 errors.
- `npm run lint` and `npm run check:boundaries`: clean.
- `npx vitest run`: no new failures.
- `npm run build`, compared against the Phase 2 numbers: total JS, chunk names, prerender files (285) and sitemap URLs (152).

**After B4, B6, B8 and at the end:** full E2E (Chromium + mobile), on a local API with an in-memory database and placeholder secrets.
