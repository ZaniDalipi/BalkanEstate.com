# Feature Inventory and Migration Ledger

> Phase 3 ledger: one row per frontend feature. Update the **Tier** and **Batch** columns in the
> same commit that changes a feature. Regenerate the measured columns with
> `node scripts/feature-inventory.mjs`.

**Tiers** ([ADR-0001](decisions/ADR-0001-two-tier-migration.md)):

- **A — bounded:** a curated public `index.ts` (re-exports only, no pages) plus a `<X>.page.ts`
  entry per lazily loaded page and a `<X>.lazy.ts` entry per other lazily loaded component. Code
  outside the feature imports only these; `check:boundaries` and ESLint enforce it
  ([ADR-0006](decisions/ADR-0006-curated-public-entries.md)).
- **B — layered:** Tier A plus `domain/`, `data/` (shared HTTP client, `<f>Keys.ts`) and
  `presentation/`. No raw `fetch`, no `services/apiService`, and no duplicated `AppContext` state.

## Status

| Feature | Target tier | Batch | Status | Notes |
|---|---|---|---|---|
| **All 45 features** | A | P3-B2 | **Done (A)** | Curated `index.ts` + 65 lazy entries; 0 deep imports from code (tests may still reach internals) |
| blog | B | Phase 2 | **Done (B)** | Reference implementation |
| map/measurement | B | P3-B1 | **Done (B)** | Moved from `src/domain` + `src/data`; on the shared HTTP client; folded into the map feature in B7b |
| analytics (view stats API) | B (part) | P3-B1 | API moved | `data/viewStatsApi.ts` replaces the second HTTP stack's `ViewStatsApiClient` |
| messaging (conversation API) | B (part) | P3-B1 | API moved | `data/conversationApi.ts`; `conversations` merges in B8 |
| calculators, valuation, room-styler, videos, comparison, guides, legal, hints, achievements | B | P3-B3 | **Done (B)** | Layered, in `MIGRATED` and `MODULES`; remaining legacy imports listed per feature in `check-boundaries.mjs`. `comparison` still moves into `properties` in B6. `onboarding` was dead and is deleted (P3-B2) |
| saved, notifications, inquiries, contact, open-houses, listing-events, auctions | B | P3-B4 | **Done (B)** | Layered, in `MIGRATED` and `MODULES`. Saved homes and searches left `AppContext`: the query cache is the only store, seeded at sign-in. `NotificationCenter`, `notificationText`, `notificationService` moved into notifications; contact and inquiry sends and the saved mutations out of `apiService` |
| business-directory | B | P3-B5a | **Done (B)** | Layered, in `MIGRATED` and `MODULES`. One `BusinessListingForm` behind the Create and Edit wrappers; `MyBusinessListings` moved in from `components/shared` (`MyBusinessListings.lazy.ts`). More files, fewer lines per file (156 files / 9,626 LOC, was 105 / 9,537) |
| agencies, agents, agency-dashboard, credentials | B | P3-B5b | **Done (B)** | Layered, in `MIGRATED` and `MODULES`. One `leaveAgency` (agencies); `useUpdateAgency` moved to agency-dashboard (cycle broken); the raw agency fetches are on the HTTP client. Big pages split (`AgencyDetailPage` 3,691 → ~130 lines, `AgentsPage` 1,063 → 128, `CredentialsSection` 1,150 → 57); `AgentLicenseModal` and the agency dialogs moved in from `components/shared`. agents keeps 2 raw `fetch` calls to Nominatim (third-party, with a lint comment) |
| account (new: `MyAccountPage`, `ProfileStatistics`, settings) | B | P3-B5c | **Done (B)** | New layered feature, in `MIGRATED` and `MODULES`; `MyAccountPage.page.ts` is the route entry. `MyAccountPage` 2,409 → 68 lines, `ProfileStatistics` 849 → 67, `AvatarCustomizer` 732 → 144 (pickers split out). The 12 + 5 raw fetches are on the HTTP client. The other features' tabs moved to their owners: `MyListings` → seller, `MyPromotions` → promotions, `MyMeasurements` → map, `ViewingRequestsTab` → open-houses (each behind a `*.lazy.ts`) |
| properties, property-details, rental, seller, search, villas | B | B6 | **Done (B)** | All six layered and in `MIGRATED`/`MODULES`. Seller (B6e): `useListingForm` 1,898 → 255 (12 hooks + 2 flows), `GeminiDescriptionGenerator` 1,023 → 131, `ListingFormFields` 690 → 66, `MyListings` 650 → 91, `MapLocationPicker` 640 → 159, `RoleSelector` 491 → 76, `FloorPlanPhotoPlacer` 479 → 77, `ListingPropertyFeatures` 352 → 66, `useLocationSearch` 332 → 150; `sellerKeys` owns `listingDraftKeys` and `gameRewardKeys` |
| developments, map, listing-sources | A + targeted B | B7 | **Done (B)** | listing-sources **Done (B)** in B7a: layered, in `MIGRATED`/`MODULES`, one socket (`socketService.onListingIngestProgress`), `AddFeedWizard` 679 → 66, progress window 523 → 96, dock 375 → 114, context 412 → 116. map **Done (B)** in B7b: layered, in `MIGRATED`/`MODULES`, third-party requests in `data/`, 11 dead files deleted, the shared sheet/Escape/polygon helpers moved from developments to `src/shared` (no map ↔ developments cycle); `useGoogleMap` and `use3DMap` still unsplit. developments **Done (targeted B)** in B7c: layered, in `MIGRATED`/`MODULES`, its 3-file cycle gone, the editor and pan/zoom rules in `domain/`, `usePolygonEditor` 451 → 31, `FollowCard` 233 → 75 |
| analytics (+ view-stats, merged in) | B | P3-B8a | Done | view-stats merged into analytics; page split |
| payments (+ `components/shared/PaymentWindow`) | B | P3-B8b | Done | checkout window moved in and split; dead payment API and `config/paymentConfig.ts` deleted |
| subscription (+ `components/shared/SubscriptionManagement`, `upgrade-plan-card`) | B | P3-B8b | Done | management page and expiry dialogs split; the tab loads lazily |
| pricing | B | P3-B8b | Done | page split (534 → 47), `usePricingPage` 679 → 68 over `usePlanCheckout`/`usePromotionChoices`; plan rules in `domain/` |
| auth, messaging, conversations, admin, promotions, promo, cities, market-pages, home | B | B8 | Pending | Characterization tests first for payments and auth |


## Measured inventory (2026-12-05, after P3-B5c)

"Deep imports in" counts import, export, `import()` and `vi.mock` specifiers from outside the
feature that reach a file other than `index.ts` or a `*.page.ts` / `*.lazy.ts` entry. Code must be
0 (enforced); tests may test internals. `functions/` and `scripts/` run without Vite and import
pure files by path, so they are not counted. (Before P3-B2: 393 from code, 210 from tests.)

| Feature | Files | LOC | `index.ts` | Lazy entries (`.page`/`.lazy`) | Deep imports in (code) | Deep imports in (tests) | Raw `fetch(` | Files using `apiService` | Files using `AppContext` |
|---|---:|---:|:-:|---:|---:|---:|---:|---:|---:|
| account | 82 | 5,093 | ✓ | 1 | 0 | 0 | 0 | 0 | 11 |
| achievements | 5 | 213 | ✓ | 0 | 0 | 0 | 0 | 0 | 0 |
| admin | 129 | 27,301 | ✓ | 1 | 0 | 9 | 4 | 0 | 8 |
| agencies | 187 | 13,280 | ✓ | 4 | 0 | 0 | 0 | 0 | 21 |
| agency-dashboard | 54 | 4,827 | ✓ | 1 | 0 | 0 | 0 | 0 | 4 |
| agents | 93 | 7,588 | ✓ | 1 | 0 | 3 | 2 | 0 | 14 |
| analytics | 20 | 2,505 | ✓ | 1 | 0 | 2 | 0 | 0 | 1 |
| auctions | 5 | 294 | ✓ | 0 | 0 | 1 | 0 | 0 | 0 |
| auth | 26 | 2,917 | ✓ | 5 | 0 | 0 | 0 | 5 | 4 |
| blog | 38 | 3,521 | ✓ | 2 | 0 | 0 | 0 | 0 | 0 |
| business-directory | 156 | 9,626 | ✓ | 3 | 0 | 8 | 0 | 0 | 8 |
| calculators | 25 | 2,107 | ✓ | 1 | 0 | 2 | 0 | 0 | 0 |
| cities | 28 | 4,753 | ✓ | 2 | 0 | 12 | 1 | 3 | 2 |
| comparison | 12 | 552 | ✓ | 0 | 0 | 0 | 0 | 0 | 0 |
| contact | 14 | 1,168 | ✓ | 1 | 0 | 4 | 0 | 0 | 2 |
| conversations | 8 | 583 | ✓ | 0 | 0 | 0 | 0 | 0 | 0 |
| credentials | 42 | 2,420 | ✓ | 0 | 0 | 0 | 0 | 0 | 0 |
| developments | 586 | 42,376 | ✓ | 7 | 0 | 25 | 1 | 0 | 15 |
| guides | 12 | 884 | ✓ | 1 | 0 | 1 | 0 | 0 | 0 |
| hints | 18 | 750 | ✓ | 1 | 0 | 0 | 0 | 0 | 0 |
| home | 37 | 8,599 | ✓ | 1 | 0 | 5 | 5 | 0 | 3 |
| inquiries | 13 | 1,098 | ✓ | 1 | 0 | 0 | 0 | 0 | 2 |
| legal | 14 | 1,616 | ✓ | 5 | 0 | 0 | 0 | 0 | 0 |
| listing-events | 31 | 1,410 | ✓ | 2 | 0 | 1 | 0 | 0 | 0 |
| listing-sources | 55 | 6,579 | ✓ | 2 | 0 | 32 | 0 | 0 | 0 |
| map | 244 | 29,979 | ✓ | 2 | 0 | 11 | 9 | 1 | 3 |
| market-pages | 25 | 1,454 | ✓ | 2 | 0 | 14 | 0 | 0 | 0 |
| messaging | 10 | 1,323 | ✓ | 1 | 0 | 0 | 0 | 2 | 3 |
| notifications | 32 | 2,150 | ✓ | 2 | 0 | 4 | 0 | 0 | 3 |
| open-houses | 41 | 2,248 | ✓ | 1 | 0 | 1 | 0 | 0 | 0 |
| payments | 7 | 1,062 | ✓ | 2 | 0 | 0 | 0 | 0 | 1 |
| pricing | 12 | 3,020 | ✓ | 1 | 0 | 5 | 3 | 0 | 1 |
| promo | 14 | 1,505 | ✓ | 2 | 0 | 10 | 0 | 0 | 0 |
| promotions | 16 | 3,318 | ✓ | 1 | 0 | 0 | 0 | 2 | 0 |
| properties | 16 | 1,500 | ✓ | 0 | 0 | 11 | 0 | 1 | 0 |
| property-details | 82 | 11,279 | ✓ | 3 | 0 | 8 | 0 | 2 | 4 |
| rental | 14 | 3,593 | ✓ | 2 | 0 | 2 | 2 | 1 | 1 |
| room-styler | 19 | 979 | ✓ | 1 | 0 | 0 | 0 | 0 | 2 |
| saved | 39 | 2,603 | ✓ | 2 | 0 | 1 | 0 | 1 | 5 |
| search | 55 | 8,531 | ✓ | 1 | 0 | 11 | 0 | 0 | 3 |
| seller | 51 | 11,381 | ✓ | 5 | 0 | 27 | 2 | 5 | 6 |
| subscription | 4 | 485 | ✓ | 1 | 0 | 0 | 3 | 0 | 1 |
| valuation | 41 | 2,916 | ✓ | 1 | 0 | 0 | 0 | 0 | 2 |
| videos | 17 | 966 | ✓ | 0 | 0 | 0 | 0 | 0 | 0 |
| view-stats | 4 | 239 | ✓ | 0 | 0 | 0 | 0 | 0 | 0 |
| villas | 10 | 3,810 | ✓ | 1 | 0 | 3 | 1 | 0 | 3 |
| **Total (46)** | 2443 | 246,401 | | | 0 | 213 | | | |

## Infrastructure (`src/infrastructure/`, P3-B1)

| Folder | Contents | Moved from |
|---|---|---|
| `api/` | `httpClient` (`apiRequest`, `uploadRequest`, `blobRequest`), `config`, `tokenService`, `payloadEncryption` | `src/shared/api/` |
| `monitoring/` | `logger`, `sentry`, `consoleSuppression` | `src/shared/utils/logger.ts`, `src/lib/sentry.ts`, `src/utils/logger.ts` (deleted, merged) |
| `realtime/` | `socketService` (the one app socket; `useSocket` deleted in B7a) | `services/socketService.ts`, `src/shared/hooks/useSocket.ts` (merged into `socketService` in B7a) |
| `storage/` | `safeLocalStorage` | `src/app/store/safeLocalStorage.ts` |

## Removed in P3-B1

- `src/data/` and `src/domain/`: a second HTTP stack and repository layer, 53 files unreachable from
  any entry point. The live parts (view stats, conversations, measurement) now use the shared client.
- `src/app/store/filterStore.ts` (a Zustand filter store that nothing imported).
- `src/features/auth/hooks/useAuthQueries.ts`, `src/features/auth/components/ExampleAuthUsage.tsx`,
  `src/components/ui/animated-cards-stack.tsx` (unused).
- The `@/domain`, `@/data` and `@/presentation` path aliases.

## Removed in P3-B2 (dead code, each re-verified: no importer in the resolved graph, no reference by name)

- `src/features/index.ts` (a barrel of 17 feature barrels, never imported) and the whole
  `src/features/onboarding` feature (never imported or routed).
- Legacy: `components/{EnterpriseCreationForm,Map/CadastreLayer,Map/SelectableCadastreLayer}.tsx`
  (duplicates of the feature copies), `components/agency-detail/*` (barrel + 3 cards),
  `components/shared/{PromotionOfferModal,AnimatedCounter,BottomNav,HeroSearchSection,Loader3D,StepByStepGuide}.tsx`,
  `components/shared/how-it-works/*`, `components/shared/subscription/*`,
  `components/ui/{apple-liquid-glass-switcher,liquid-glass,text-scroll-animation}.tsx`,
  `constants/index.ts` (shadowed by `constants.ts`), `hooks/usePromotions.ts`,
  `utils/{cityData,location,e2eEncryption}.ts`.
- `src/shared/index.ts`, `src/components/ui/{aurora-background,avatar,empty,gooey-text-morphing,text-scroll-animation}.tsx`,
  `src/hooks/useSwipeGesture.ts`, `src/i18n/{LanguageSelector,TranslationContext}.tsx`.
- `playwright-report/index.html` untracked (build output; the folder is git-ignored).
- 41 files in all. Built CSS lost 71 classes that only these files used (checked: none is
  built dynamically by live code).

## Legacy root files: where each one goes (P3-B2 classification)

Resolved from the import graph (production code; a legacy file used only by other legacy files
counts their consumers). "One feature" files move into that feature in its Tier B batch; "shared"
files move to `src/shared` (UI, pure utils) or `src/infrastructure` (I/O) in B9; "app shell" files
move to `src/app`. Totals: 15 one feature, 46 shared, 21 app shell, 0 unused.

| Legacy file | Used by (resolved through other legacy files) | Proposed home |
|---|---|---|
| `components/AgenciesListPage.tsx` | app, feature:agencies | shared |
| `components/AgenciesMap.tsx` | feature:agencies | features/agencies |
| `components/AgencyDetailPage.tsx` | app, feature:agencies | shared |
| `components/AgencyJoinRequestsModal.tsx` | app, feature:agencies | shared |
| `components/AgencyPage.tsx` | feature:agencies | features/agencies |
| `components/FeaturedAgencies.tsx` | feature:agencies, feature:agents, feature:property-details, feature:saved | shared |
| `components/InvitationCodeModal.tsx` | app, feature:agencies | shared |
| `components/shared/AchievementsSection.tsx` | app, feature:agencies, feature:agents | shared |
| `components/shared/AgenciesHeroBanner.tsx` | app, feature:agencies | shared |
| `components/shared/AgencyBadge.tsx` | feature:agents | features/agents |
| `components/shared/AgencyCreationModal.tsx` | feature:seller | features/seller |
| `components/shared/AgencyManagementSection.tsx` | app | app shell (src/app) |
| `components/shared/AgentLicenseModal.tsx` | app | app shell (src/app) |
| `components/shared/AgentReviewForm.tsx` | feature:agents | features/agents |
| `components/shared/AgentsHeroBanner.tsx` | feature:agents | features/agents |
| `components/shared/AlertDialog.tsx` | app, feature:seller | shared |
| ~~`components/shared/AvatarCustomizer.tsx`~~ | — | moved to `account` (P3-B5c) |
| `components/shared/Decorative3D.tsx` | app, feature:agencies, feature:agents, feature:cities, feature:pricing, feature:saved | shared |
| `components/shared/DefaultAvatar.tsx` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:blog, feature:business-directory, feature:home, feature:inquiries, feature:messaging, feature:property-details, feature:rental, feature:saved, feature:search, feature:villas, src-shared | shared |
| `components/shared/DiscountGameModal.tsx` | app | app shell (src/app) |
| `components/shared/ExploreCitiesHeroBanner.tsx` | feature:cities | features/cities |
| `components/shared/FeaturedSubscriptionCard.tsx` | app, feature:agencies | shared |
| `components/shared/FeaturedSubscriptionDialog.tsx` | app, feature:agencies | shared |
| `components/shared/Footer.tsx` | app, feature:agencies, feature:agents, feature:business-directory, feature:calculators, feature:cities, feature:guides, feature:home, feature:legal, feature:market-pages, feature:pricing, feature:property-details, feature:rental, feature:saved, feature:search, feature:seller, feature:valuation, feature:villas | shared |
| `components/shared/FooterCityscape.tsx` | app, feature:agencies, feature:agents, feature:business-directory, feature:calculators, feature:cities, feature:guides, feature:home, feature:legal, feature:market-pages, feature:pricing, feature:property-details, feature:rental, feature:saved, feature:search, feature:seller, feature:valuation, feature:villas | shared |
| `components/shared/Header.tsx` | app | app shell (src/app) |
| `components/shared/HowItWorksPage.tsx` | app | app shell (src/app) |
| ~~`components/shared/ListingCardSkeleton.tsx`~~ | — | moved to `seller` (P3-B6e; only My Listings used it) |
| `components/shared/ListingLimitWarningModal.tsx` | app | app shell (src/app) |
| `components/shared/Modal.tsx` | app, feature:agencies, feature:comparison, feature:pricing, feature:property-details, feature:search, feature:seller, feature:subscription | shared |
| ~~`components/shared/MyAccountPage.tsx`~~ | — | moved to `account` (P3-B5c) |
| ~~`components/shared/MyBusinessListings.tsx`~~ | — | moved to `business-directory` (P3-B5a) |
| ~~`components/shared/MyListings.tsx`~~ | — | moved to `seller` (P3-B5c) |
| ~~`components/shared/MyMeasurements.tsx`~~ | — | moved to `map` (P3-B5c) |
| ~~`components/shared/MyPromotions.tsx`~~ | — | moved to `promotions` (P3-B5c) |
| ~~`components/shared/NumberInputWithSteppers.tsx`~~ | — | moved to `seller` (P3-B6e) |
| `components/shared/PaymentWindow.tsx` | app, feature:pricing, feature:seller, feature:subscription | **moved** to `features/payments` (P3-B8b) |
| ~~`components/shared/ProfileStatistics.tsx`~~ | — | moved to `account` (P3-B5c) |
| `components/shared/SavedItemsHeroBanner.tsx` | feature:saved | **moved** to `features/saved/presentation/components` (P3-B4) |
| `components/shared/SavedSearchesHeroBanner.tsx` | feature:saved | **moved** to `features/saved/presentation/components` (P3-B4) |
| `components/shared/Sidebar.tsx` | app | app shell (src/app) |
| `components/shared/StarRating.tsx` | feature:agents, feature:saved | shared |
| `components/shared/SubscriptionManagement.tsx` | app | **moved** to `features/subscription`, split (P3-B8b) |
| `components/shared/Toast.tsx` | feature:rental, feature:saved, feature:search, feature:villas | shared |
| `components/shared/UserAvatar.tsx` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:blog, feature:business-directory, feature:home, feature:inquiries, feature:messaging, src-shared | shared |
| ~~`components/shared/UserListingsSuggestions.tsx`~~ | — | moved to `account` (P3-B5c) |
| ~~`components/shared/ViewingRequestsTab.tsx`~~ | — | moved to `open-houses` (P3-B5c) |
| `components/shared/upgrade-plan-card/UpgradeOptionsGrid.tsx` | app | **moved** to `features/subscription/presentation/management/upgrade` (P3-B8b) |
| `components/shared/upgrade-plan-card/UpgradePlanCard.tsx` | app | **moved** to `features/subscription/presentation/management/upgrade` (P3-B8b) |
| `components/shared/upgrade-plan-card/index.ts` | app | **deleted** (P3-B8b; replaced by `domain/upgradeCards`) |
| `components/shared/upgrade-plan-card/useUpgradeOptions.ts` | app | **deleted** (P3-B8b; replaced by `domain/upgradeCards`) |
| `components/ui/image-stream-hero.tsx` | feature:home | features/home |
| `components/ui/liquid-glass-button.tsx` | app, feature:rental, feature:seller, feature:villas | shared |
| ~~`components/ui/liquid-glass-control.tsx`~~ | — | moved to `seller` as `form/LiquidGlassControl` (P3-B6e) |
| `config/cadastreLayers.ts` | feature:map | features/map |
| `config/galleryImages.ts` | feature:property-details, src-shared | shared |
| `config/legacyCloudinary.ts` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:analytics, feature:blog, feature:business-directory, feature:cities, feature:comparison, feature:developments, feature:home, feature:inquiries, feature:listing-sources, feature:map, feature:messaging, feature:pricing, feature:promo, feature:promotions, feature:property-details, feature:rental, feature:room-styler, feature:saved, feature:search, feature:seller, feature:villas, functions, src-shared | shared (used by functions/scripts: keep a path they can import) |
| `config/mapStyles.ts` | feature:cities, feature:map, feature:property-details | shared |
| `config/mediaConfig.ts` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:analytics, feature:blog, feature:business-directory, feature:cities, feature:comparison, feature:developments, feature:home, feature:inquiries, feature:listing-sources, feature:map, feature:messaging, feature:pricing, feature:promo, feature:promotions, feature:property-details, feature:rental, feature:room-styler, feature:saved, feature:search, feature:seller, feature:villas, functions, src-shared | shared (used by functions/scripts: keep a path they can import) |
| `config/paymentConfig.ts` | feature:payments | **deleted** (P3-B8b: only reached through unused API functions) |
| `config/seededCityImages.ts` | feature:admin | features/admin |
| `constants.ts` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:analytics, feature:auth, feature:blog, feature:business-directory, feature:calculators, feature:cities, feature:comparison, feature:credentials, feature:guides, feature:home, feature:inquiries, feature:legal, feature:map, feature:market-pages, feature:messaging, feature:payments, feature:pricing, feature:promotions, feature:property-details, feature:rental, feature:room-styler, feature:saved, feature:search, feature:seller, feature:subscription, feature:valuation, feature:villas, src-shared | shared |
| `constants/countries.ts` | feature:admin, feature:agents, feature:property-details, feature:rental, feature:saved, feature:search, feature:villas, src-shared | shared |
| `constants/icons.ts` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:analytics, feature:auth, feature:blog, feature:business-directory, feature:calculators, feature:cities, feature:comparison, feature:credentials, feature:guides, feature:home, feature:inquiries, feature:legal, feature:map, feature:market-pages, feature:messaging, feature:payments, feature:pricing, feature:promotions, feature:property-details, feature:rental, feature:room-styler, feature:saved, feature:search, feature:seller, feature:subscription, feature:valuation, feature:villas, src-shared | shared |
| `constants/phoneCountryCodes.ts` | app, feature:auth, feature:developments, src-shared | shared |
| `context/AlertContext.tsx` | app, feature:seller | shared |
| `context/AppContext.tsx` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:analytics, feature:auth, feature:business-directory, feature:cities, feature:contact, feature:developments, feature:home, feature:inquiries, feature:map, feature:messaging, feature:notifications, feature:payments, feature:pricing, feature:property-details, feature:rental, feature:room-styler, feature:saved, feature:search, feature:seller, feature:subscription, feature:valuation, feature:villas, src-shared | shared |
| `services/apiService.ts` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:analytics, feature:auth, feature:business-directory, feature:cities, feature:contact, feature:developments, feature:home, feature:inquiries, feature:map, feature:messaging, feature:notifications, feature:payments, feature:pricing, feature:promotions, feature:property-details, feature:rental, feature:room-styler, feature:saved, feature:search, feature:seller, feature:subscription, feature:valuation, feature:villas, src-shared | shared |
| `services/geminiService.ts` | feature:rental, feature:room-styler, feature:search, feature:seller, feature:villas | shared |
| `services/notificationService.ts` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:analytics, feature:auth, feature:business-directory, feature:cities, feature:contact, feature:developments, feature:home, feature:inquiries, feature:map, feature:messaging, feature:notifications, feature:payments, feature:pricing, feature:property-details, feature:rental, feature:room-styler, feature:saved, feature:search, feature:seller, feature:subscription, feature:valuation, feature:villas, src-shared | **moved** to `features/notifications/presentation/dom` (P3-B4) |
| `services/osmService.ts` | app, feature:agencies, feature:cities, feature:map, feature:rental, feature:room-styler, feature:search, feature:seller, feature:valuation, feature:villas | shared |
| `services/propertyService.ts` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:analytics, feature:auth, feature:business-directory, feature:cities, feature:contact, feature:developments, feature:home, feature:inquiries, feature:map, feature:messaging, feature:notifications, feature:payments, feature:pricing, feature:property-details, feature:rental, feature:room-styler, feature:saved, feature:search, feature:seller, feature:subscription, feature:valuation, feature:villas, src-shared | shared |
| `types.ts` | app, feature:admin, feature:agencies, feature:agency-dashboard, feature:agents, feature:analytics, feature:auth, feature:business-directory, feature:calculators, feature:cities, feature:comparison, feature:contact, feature:developments, feature:guides, feature:home, feature:inquiries, feature:legal, feature:listing-sources, feature:map, feature:market-pages, feature:messaging, feature:notifications, feature:payments, feature:pricing, feature:promotions, feature:properties, feature:property-details, feature:rental, feature:room-styler, feature:saved, feature:search, feature:seller, feature:subscription, feature:valuation, feature:videos, feature:villas, src-shared | shared |
| `utils/amenityMatch.ts` | feature:rental, feature:saved, feature:search, feature:villas | shared |
| `utils/api.ts` | src-shared | shared |
| `utils/balkanLocations.ts` | app, feature:agencies, feature:business-directory, feature:developments, feature:rental, feature:search, feature:seller, feature:villas, src-shared | shared |
| `utils/bedroomFilter.ts` | feature:rental, feature:saved, feature:search, feature:villas | shared |
| `utils/currency.ts` | app, feature:agencies, feature:agents, feature:analytics, feature:calculators, feature:cities, feature:comparison, feature:listing-events, feature:map, feature:messaging, feature:promotions, feature:property-details, feature:rental, feature:search, feature:seller, feature:valuation, feature:villas, src-shared | shared |
| `utils/featureMatchRequest.ts` | feature:rental, feature:saved, feature:search, feature:villas | shared |
| `utils/priceUtils.ts` | feature:property-details, src-shared | shared |
| `utils/propertyUtils.ts` | feature:rental, feature:saved, feature:search, feature:villas | shared |
| `utils/slug.ts` | app, feature:agents, feature:business-directory, feature:home, feature:messaging, feature:property-details, feature:rental, feature:saved, feature:search, feature:villas, functions, src-shared | shared (used by functions/scripts: keep a path they can import) |
