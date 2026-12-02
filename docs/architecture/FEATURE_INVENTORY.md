# Feature Inventory and Migration Ledger

> Phase 3 ledger: one row per frontend feature. Update the **Tier** and **Batch** columns in the
> same commit that changes a feature. Regenerate the measured columns with
> `node scripts/feature-inventory.mjs`.

**Tiers** ([ADR-0001](decisions/ADR-0001-two-tier-migration.md)):

- **A — bounded:** public `index.ts` (no pages, no heavy libraries) and `<Page>.page.ts` entries.
  Every outside import goes through them, and the feature is listed in `check:boundaries` and ESLint.
- **B — layered:** Tier A plus `domain/`, `data/` (shared HTTP client, `<f>Keys.ts`) and
  `presentation/`. No raw `fetch`, no `services/apiService`, and no duplicated `AppContext` state.

## Status

| Feature | Target tier | Batch | Status | Notes |
|---|---|---|---|---|
| blog | B | Phase 2 | **Done (B)** | Reference implementation |
| map/measurement | B | P3-B1 | **Done (B)** | Moved from `src/domain` + `src/data`; on the shared HTTP client |
| analytics (view stats API) | B (part) | P3-B1 | API moved | `data/viewStatsApi.ts` replaces the second HTTP stack's `ViewStatsApiClient` |
| messaging (conversation API) | B (part) | P3-B1 | API moved | `data/conversationApi.ts`; `conversations` merges in B8 |
| calculators, valuation, room-styler, videos, comparison, guides, legal, hints, achievements, onboarding | B | B3 | Pending | |
| saved, notifications, inquiries, contact, open-houses, listing-events, auctions | B | B4 | Pending | `saved` leaves `AppContext` |
| agencies, agents, agency-dashboard, business-directory, credentials | B | B5 | Pending | Dedupe the three `leaveAgency` implementations |
| properties, property-details, rental, seller, search, villas | B (API/keys) | B6 | Pending | Large hooks split only along clear seams |
| developments, map, listing-sources | A + targeted B | B7 | Pending | Fix the `developments` 3-file cycle |
| auth, pricing, subscription, payments, messaging, conversations, analytics, view-stats, admin, promotions, promo, cities, market-pages, home | B | B8 | Pending | Characterization tests first for payments and auth |

All 46 features get Tier A in B2.

## Measured inventory (2026-12-02, after P3-B1)

"Deep imports in" counts import, export, `import()` and `vi.mock` specifiers from outside the
feature that reach into any file other than `index.ts` or a `*.page.ts` entry. Tests are included.

| Feature | Files | LOC | `index.ts` | Page entries | Deep imports in | Raw `fetch(` | Files using `apiService` | Files using `AppContext` |
|---|---:|---:|:-:|---:|---:|---:|---:|---:|
| achievements | 1 | 124 | — | 0 | 2 | 0 | 0 | 0 |
| admin | 128 | 27,295 | ✓ | 0 | 12 | 4 | 0 | 8 |
| agencies | 16 | 2,661 | ✓ | 0 | 25 | 0 | 0 | 2 |
| agency-dashboard | 45 | 4,682 | ✓ | 0 | 2 | 0 | 0 | 3 |
| agents | 25 | 6,995 | ✓ | 0 | 10 | 5 | 3 | 4 |
| analytics | 19 | 2,528 | ✓ | 0 | 6 | 0 | 0 | 1 |
| auctions | 4 | 285 | — | 0 | 3 | 0 | 0 | 0 |
| auth | 21 | 2,871 | ✓ | 0 | 9 | 0 | 5 | 4 |
| blog | 38 | 3,517 | ✓ | 2 | 0 | 0 | 0 | 0 |
| business-directory | 103 | 9,520 | ✓ | 0 | 21 | 0 | 0 | 5 |
| calculators | 6 | 1,702 | ✓ | 0 | 6 | 0 | 0 | 0 |
| cities | 26 | 4,743 | ✓ | 0 | 21 | 1 | 3 | 2 |
| comparison | 4 | 359 | ✓ | 0 | 2 | 0 | 0 | 0 |
| contact | 6 | 956 | — | 0 | 5 | 0 | 1 | 1 |
| conversations | 8 | 580 | ✓ | 0 | 2 | 0 | 0 | 0 |
| credentials | 3 | 1,300 | — | 0 | 6 | 0 | 0 | 0 |
| developments | 579 | 42,341 | ✓ | 0 | 70 | 1 | 0 | 15 |
| guides | 3 | 718 | — | 0 | 7 | 0 | 0 | 0 |
| hints | 16 | 736 | ✓ | 0 | 2 | 0 | 0 | 0 |
| home | 35 | 8,584 | — | 0 | 10 | 5 | 0 | 3 |
| inquiries | 3 | 816 | — | 0 | 3 | 0 | 2 | 2 |
| legal | 7 | 1,608 | — | 0 | 6 | 0 | 0 | 0 |
| listing-events | 28 | 1,411 | ✓ | 0 | 11 | 0 | 0 | 0 |
| listing-sources | 53 | 6,565 | ✓ | 0 | 38 | 0 | 0 | 0 |
| map | 241 | 29,484 | ✓ | 0 | 32 | 9 | 1 | 3 |
| market-pages | 22 | 1,439 | — | 0 | 33 | 0 | 0 | 0 |
| messaging | 9 | 1,316 | ✓ | 0 | 2 | 0 | 2 | 3 |
| notifications | 5 | 1,098 | ✓ | 0 | 4 | 0 | 0 | 1 |
| onboarding | 3 | 343 | ✓ | 0 | 0 | 0 | 1 | 1 |
| open-houses | 23 | 1,354 | ✓ | 0 | 12 | 0 | 0 | 0 |
| payments | 5 | 1,053 | ✓ | 0 | 2 | 0 | 0 | 1 |
| pricing | 10 | 3,008 | — | 0 | 8 | 3 | 0 | 1 |
| promo | 12 | 1,496 | ✓ | 0 | 18 | 0 | 0 | 0 |
| promotions | 14 | 2,786 | ✓ | 0 | 9 | 0 | 2 | 0 |
| properties | 17 | 1,625 | ✓ | 0 | 37 | 0 | 1 | 0 |
| property-details | 79 | 11,255 | ✓ | 0 | 41 | 0 | 2 | 4 |
| rental | 11 | 3,569 | — | 0 | 16 | 2 | 1 | 1 |
| room-styler | 7 | 646 | ✓ | 0 | 1 | 0 | 0 | 1 |
| saved | 11 | 1,858 | ✓ | 0 | 8 | 0 | 2 | 3 |
| search | 54 | 8,506 | ✓ | 0 | 46 | 0 | 0 | 3 |
| seller | 45 | 10,699 | ✓ | 0 | 50 | 2 | 5 | 5 |
| subscription | 2 | 474 | — | 0 | 2 | 3 | 0 | 1 |
| valuation | 15 | 2,240 | ✓ | 0 | 2 | 0 | 0 | 1 |
| videos | 5 | 881 | ✓ | 0 | 0 | 1 | 0 | 0 |
| view-stats | 3 | 240 | — | 0 | 5 | 0 | 0 | 0 |
| villas | 8 | 3,795 | — | 0 | 5 | 1 | 1 | 3 |
| **Total (46)** | 1778 | 222,062 | | | 612 | | | |

## Infrastructure (`src/infrastructure/`, P3-B1)

| Folder | Contents | Moved from |
|---|---|---|
| `api/` | `httpClient` (`apiRequest`, `uploadRequest`, `blobRequest`), `config`, `tokenService`, `payloadEncryption` | `src/shared/api/` |
| `monitoring/` | `logger`, `sentry`, `consoleSuppression` | `src/shared/utils/logger.ts`, `src/lib/sentry.ts`, `src/utils/logger.ts` (deleted, merged) |
| `realtime/` | `socketService`, `useSocket` | `services/socketService.ts`, `src/shared/hooks/useSocket.ts` (the two clients merge in B7) |
| `storage/` | `safeLocalStorage` | `src/app/store/safeLocalStorage.ts` |

## Removed in P3-B1

- `src/data/` and `src/domain/`: a second HTTP stack and repository layer, 53 files unreachable from
  any entry point. The live parts (view stats, conversations, measurement) now use the shared client.
- `src/app/store/filterStore.ts` (a Zustand filter store that nothing imported).
- `src/features/auth/hooks/useAuthQueries.ts`, `src/features/auth/components/ExampleAuthUsage.tsx`,
  `src/components/ui/animated-cards-stack.tsx` (unused).
- The `@/domain`, `@/data` and `@/presentation` path aliases.
