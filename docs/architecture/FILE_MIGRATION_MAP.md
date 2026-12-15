# File Migration Map — BalkanEstateAI

> Phase 1 deliverable. Every move keeps a re-export shim at the old path until it has 0 importers (removed in Phase 6).
>
> **Classification codes**
>
> | Code | Meaning |
> |---|---|
> | KEEP | Keep unchanged |
> | →F | Move into a feature |
> | →S | Move into shared |
> | →I | Move into infrastructure |
> | SPLIT | Split responsibilities |
> | CONS | Consolidate duplicates |
> | INV | Investigate further |
> | RM? | Potential removal after verification |
>
> **Phases:** 2 = pilot · 3 = frontend · 4 = backend · 5 = contracts · 6 = cleanup. **Risk:** C/H/M/L.
>
> **How RM? was checked:** the import graph found 0 importers, *and* a basename grep across every `.ts/.tsx/.js/.mjs` file outside `node_modules`, `dist` and `backend` found no reference (lazy imports, `routePreload.ts` and tests included). Before deletion: re-run both checks, then the build and the tests.

## 1. Frontend root files

| Current | Proposed destination | Domain | Reason | Dependencies | Risk | Phase | Class |
|---|---|---|---|---|---|---|---|
| `index.tsx` | unchanged | app | Entry point; init side effects | Sentry, PWA, security | L | — | KEEP |
| `App.tsx` (851) | unchanged, but reduced to providers + router; `MainLayout` → `src/app/layout/MainLayout.tsx`; `GlobalHead` → `src/app/layout/GlobalHead.tsx` | app | 851 LOC with layout and modal orchestration | `AppContext`, legacy Header and Sidebar | M | 3 | SPLIT |
| `types.ts` (976) | re-exports only, then removed; definitions live in `src/shared/types/*` or features | shared | 37 names defined twice; `UserRole` ×3 | 174 importer files | M | 3→6 | CONS |
| `constants.ts` | `src/shared/constants/index.ts` (shim stays) | shared | Re-export of `constants/icons` | 171 importers | L | 3 | →S |
| `vite-env.d.ts`, `index.html`, configs | unchanged | — | Tooling | — | L | — | KEEP |
| `tsconfig.json` | add `exclude: ["backend","functions","dist*"]` or a new `tsconfig.app.json`; strict later | tooling | 6,484 false errors | CI | L | 2 | SPLIT |
| `merge-translations.js` | `scripts/i18n/merge-translations.js` | tooling | Root clutter | — | L | 6 | INV |
| `run-tests.sh` | fix or remove the broken targets | tooling | Calls npm scripts that don't exist | — | L | 2 | INV |
| `playwright-report/index.html` | remove from git (already in `.gitignore`) | tooling | Committed build output | — | L | 6 | RM? |

## 2. `components/` (legacy, 76 files)

### 2.1 Agencies cluster → `src/features/agencies`
| Current | Destination | Reason | Risk | Phase | Class |
|---|---|---|---|---|---|
| `components/AgencyDetailPage.tsx` (3,696; 35 useState, 11 raw fetch, socket) | `features/agencies/components/detail/*` (sections) + `features/agencies/api/agencyDetailApi.ts` + hooks per flow | God component; raw fetch; agency permissions | **H** | 3 | SPLIT + →F |
| `components/AgenciesListPage.tsx` (759) | `features/agencies/components/AgenciesListPage.tsx` | Page lazy-loaded by the router from the legacy path | M | 3 | →F |
| `components/AgenciesMap.tsx` | `features/agencies/components/AgenciesMap.tsx` | | L | 3 | →F |
| `components/AgencyJoinRequestsModal.tsx`, `InvitationCodeModal.tsx` | `features/agencies/components/membership/` | Joining an agency | M | 3 | →F |
| `components/AgencyPage.tsx`, `FeaturedAgencies.tsx` | `features/agencies/components/` | | L | 3 | →F |
| `components/agency-detail/{AgencyContactCard,AgencyPropertyCard,AgencyQuickStats}.tsx` | `features/agencies/components/detail/` | | L | 3 | →F |
| `components/agency-detail/index.ts` | — | Barrel with 0 importers | L | 6 | RM? |
| `components/shared/{AgencyBadge,AgenciesHeroBanner,AgentsHeroBanner}.tsx` | `features/agencies/components/` | Domain UI placed in "shared" | L | 3 | →F |
| `components/shared/AgencyCreationModal.tsx` (1,085), `AgencyManagementSection.tsx` (750) | `features/agencies/components/manage/` (split form, steps and api) | Raw fetch; type errors (baseline) | M | 3 | SPLIT + →F |
| `components/shared/AgentLicenseModal.tsx`, `AgentReviewForm.tsx` | `features/agents` (inside agencies) | | L | 3 | →F |
| `components/shared/FeaturedSubscriptionCard.tsx`, `FeaturedSubscriptionDialog.tsx` | `features/billing/components/featured/` | Agency featured subscription is billing | M | 3 | →F |

### 2.2 Billing cluster → `src/features/billing`
| Current | Destination | Reason | Risk | Phase | Class |
|---|---|---|---|---|---|
| `components/shared/SubscriptionManagement.tsx` (2,302; 16 raw fetch) | `features/billing/components/subscription/*` + `billing/api/*` | God component on the money path | **C** | 3 | SPLIT + →F |
| `components/shared/PaymentWindow.tsx` (1,612) | `features/billing/components/checkout/*` | Payment UI with raw fetch | **C** | 3 | SPLIT + →F |
| `components/shared/upgrade-plan-card/*` | `features/billing/components/upgrade/` | Includes a type error (`useUpgradeOptions.ts:155`) | M | 3 | →F |
| `components/shared/subscription/{NoSubscriptionView,subscriptionConstants}.ts(x)` | `features/billing/` | | L | 3 | →F |
| `components/shared/subscription/index.ts` | — | Barrel, 0 importers | L | 6 | RM? |
| `components/shared/ListingLimitWarningModal.tsx`, `DiscountGameModal.tsx` | `features/billing/components/` | Lazy-loaded by `App.tsx` | L | 3 | →F |
| `components/shared/PromotionOfferModal.tsx` | — | 0 references | L | 6 | RM? |
| `components/shared/MyPromotions.tsx` | `features/promotions/components/` | | L | 3 | →F |

### 2.3 Account cluster → `src/features/account`
| Current | Destination | Reason | Risk | Phase | Class |
|---|---|---|---|---|---|
| `components/shared/MyAccountPage.tsx` (2,410; 12 raw fetch) | `features/account/components/MyAccountPage.tsx` + tab components + `account/api` | God page; route `account/:tab` | H | 3 | SPLIT + →F |
| `components/shared/ProfileStatistics.tsx` (849, 5 raw fetch) | `features/account/components/stats/` using `features/analytics` api | | M | 3 | SPLIT + →F |
| `components/shared/{MyListings,MyBusinessListings,MyMeasurements,ViewingRequestsTab,UserListingsSuggestions}.tsx` | `features/account/components/tabs/` (each calls the owning feature's public api) | | M | 3 | →F |
| `components/shared/{AvatarCustomizer,UserAvatar,DefaultAvatar}.tsx` | `src/shared/components/avatar/` (UserAvatar has 20 importers) | Generic UI | L | 3 | →S |
| `components/shared/AchievementsSection.tsx` (790) | `features/hints` (gamification) | | L | 3 | →F |

### 2.4 Layout, content, generic UI
| Current | Destination | Reason | Risk | Phase | Class |
|---|---|---|---|---|---|
| `components/shared/{Header,Sidebar,Footer,FooterCityscape}.tsx` | `src/app/layout/` (Footer has 28 importers; keep the shim) | App shell | M | 3 | →F (app) + CONS (FooterCityscape: 2 diverged copies) |
| `components/shared/HowItWorksPage.tsx` (1,957) + `how-it-works/{HowItWorksIcons,VideoPlaceholder}.tsx` | `features/content/how-it-works/` | Content page | L | 3 | →F |
| `components/shared/how-it-works/index.ts` | — | Barrel, 0 importers | L | 6 | RM? |
| `components/shared/{ExploreCitiesHeroBanner,SavedItemsHeroBanner,SavedSearchesHeroBanner}.tsx` | `features/market`, `features/saved` | | L | 3 | →F |
| `components/shared/Decorative3D.tsx` (970) | `src/shared/components/decor/` | Generic decoration | L | 3 | →S |
| `components/shared/{AlertDialog,Toast,StarRating,ListingCardSkeleton}.tsx` | `src/shared/components/ui/*` (identical copies already exist there) | Duplicates | L | 3 | CONS |
| `components/shared/{Modal,NumberInputWithSteppers}.tsx` | `src/shared/components/ui/*` (diverged; merge behaviour, then a single copy) | Duplicates | M | 3 | CONS |
| `components/shared/{AnimatedCounter,BottomNav,HeroSearchSection,Loader3D,StepByStepGuide}.tsx` | — | 0 references | L | 6 | RM? |
| `components/ui/liquid-glass-button.tsx` (9 importers), `liquid-glass-control.tsx`, `image-stream-hero.tsx` | `src/shared/components/ui/` | Generic UI | L | 3 | →S |
| `components/ui/{apple-liquid-glass-switcher,liquid-glass,text-scroll-animation}.tsx` | — | 0 references (text-scroll-animation is only mentioned in a comment) | L | 6 | RM? |
| `components/EnterpriseCreationForm.tsx` | — | Dead duplicate; `App.tsx:62` lazy-loads `src/features/seller/components/EnterpriseCreationForm` | L | 6 | RM? |
| `components/Map/{CadastreLayer,SelectableCadastreLayer}.tsx` | — | Dead duplicates of `src/features/map/components/*` | L | 6 | RM? |

## 3. Other legacy root folders

| Current | Destination | Domain | Reason | Risk | Phase | Class |
|---|---|---|---|---|---|---|
| `config/mediaConfig.ts` (111 importers) | `src/infrastructure/media/mediaConfig.ts` | infra | Image URL contract with R2 | M | 3 | →I |
| `config/legacyCloudinary.ts` | `src/infrastructure/media/` | infra | Fallback for legacy media | L | 3 | →I + INV (still needed after the R2 migration?) |
| `config/paymentConfig.ts` (430) | `features/billing/config.ts` | billing | | M | 3 | →F |
| `config/mapStyles.ts`, `config/cadastreLayers.ts` | `features/map/config/` | map | | L | 3 | →F |
| `config/galleryImages.ts`, `config/seededCityImages.ts` | `features/home/data/`, `features/market/data/` | | | L | 3 | →F |
| `constants/icons.ts` (1,044) | `src/shared/constants/icons.ts` | shared | | L | 3 | →S |
| `constants/countries.ts`, `phoneCountryCodes.ts` | `src/shared/places/` | shared | | L | 3 | →S |
| `constants/index.ts` | — | — | Shadowed by `constants.ts` (file wins over directory) | L | 6 | RM? |
| `context/AppContext.tsx` (823, 111 importers) | split: `features/auth` (session), feature queries (properties, saved, conversations), `app/store/uiStore` (modals), URL (search state), `src/infrastructure/realtime` (socket) | app | God store; duplicated server state | **C** | 3 | SPLIT |
| `context/AlertContext.tsx` | `uiStore` alert slice or `shared/hooks/useConfirmation` | shared | One of four feedback mechanisms | M | 3 | CONS |
| `hooks/usePromotions.ts` | — | — | 0 references; replaced by `features/promotions/hooks/usePromotionData.ts` | L | 6 | RM? |
| `services/apiService.ts` (2,570, 123 exports) | split by domain into `features/<f>/api/*Api.ts` using `httpClient` | all | Second HTTP stack, `@deprecated` | **H** | 3 | SPLIT + CONS |
| `services/socketService.ts` | `src/infrastructure/realtime/socketClient.ts` (merged with `src/shared/hooks/useSocket.ts`) | infra | Two socket clients | M | 3 | CONS + →I |
| `services/geminiService.ts` (13 importers) | `features/<consumer>/api` via backend `/api/ai` **[INV: does the frontend call Gemini directly? the `@google/genai` dependency suggests yes]** | ai | Possible API key exposure in the browser | **H** | 3 | INV |
| `services/osmService.ts` (19) | `src/infrastructure/geo/osmClient.ts` | geo | Third-party HTTP | L | 3 | →I |
| `services/propertyService.ts`, `notificationService.ts` | `features/properties/api`, `features/notifications/api` | | | L | 3 | →F |
| `utils/currency.ts` (41), `slug.ts` (19), `priceUtils.ts` | `src/shared/utils/` | shared | Generic | L | 3 | →S |
| `utils/balkanLocations.ts` (831, 24 importers) | `src/shared/places/balkanLocations.ts` | shared | Reference data | L | 3 | →S |
| `utils/propertyUtils.ts`, `amenityMatch.ts`, `bedroomFilter.ts`, `featureMatchRequest.ts` | `features/properties/utils/`, `features/search/utils/` | | Domain logic | L | 3 | →F |
| `utils/api.ts` | — after its consumers move to `httpClient` | infra | Fourth HTTP helper | M | 3 | CONS |
| `utils/cityData.ts`, `utils/location.ts` (0 bytes), `utils/e2eEncryption.ts` (348) | — | — | Empty / 0 references | L | 6 | RM? |

## 4. `src/` (non-feature)

| Current | Destination | Reason | Risk | Phase | Class |
|---|---|---|---|---|---|
| `src/app/**` | KEEP; add `layout/`; `store/filterStore.ts` RM? | Shell | L | 3 | KEEP |
| `src/app/store/filterStore.ts` | — | 0 references; duplicates AppContext search state | L | 6 | RM? |
| `src/app/router/routeElements.tsx:206` raw fetch | via `features/agencies/api` | F4 | L | 3 | SPLIT |
| `src/shared/api/*` (httpClient, tokenService, payloadEncryption, config) | `src/infrastructure/http/*` (shim at `src/shared/api`, 82 importers) | Infrastructure, not shared domain code | M | 3 | →I |
| `src/shared/query/queryKeys.ts` | re-export index of feature key factories | Ownership | M | 3 | SPLIT |
| `src/shared/query/hooks/useProducts.ts` | `features/billing/api/useProducts.ts` | Domain code in shared; 9 type errors | M | 3 | →F |
| `src/shared/utils/{subscriptionHelpers,seller,floorplans,z360Tour}.ts`, `src/shared/z360/*`, `src/shared/map/{villaMarker,closedListing}.ts`, `src/shared/property/*` | billing, listing-editor, residences/properties, map, properties | Domain code in shared | M | 3 | →F |
| `src/shared/components/NotificationCenter.tsx`, `Z360Tour*.tsx` | `features/notifications`, `features/properties` | Uses the legacy socket | M | 3 | →F |
| `src/shared/{geo,places,search,interaction,illustrations,hooks,constants,types,config}` | KEEP (check each file for domain leaks) | Generic | L | 3 | KEEP |
| `src/shared/index.ts`, `src/features/index.ts` | — | Barrels with 0 importers | L | 6 | RM? |
| `src/components/ui/*` (44) | `src/shared/components/ui/` (merge with the existing copies) | Two UI folders | M | 3 | CONS |
| `src/components/ui/{animated-cards-stack,aurora-background,avatar,empty,gooey-text-morphing,text-scroll-animation}.tsx` | — | 0 importers | L | 6 | RM? |
| `src/components/property/*` (14 files, 5.3k LOC) | `features/properties/components/` | Feature code; cycle with property-details | M | 3 | →F |
| `src/components/map/*` | `features/map/components/` | Feature code | M | 3 | →F |
| `src/components/seo/*` | `src/shared/components/seo/` | Generic | L | 3 | →S |
| `src/components/{marketing,blocks,search,shared}` | `src/shared/components/` or the owning feature | | L | 3 | INV |
| `src/domain/**` (42 files) | measurement use cases → `features/map/domain`; the rest RM? | Abandoned layer; only `features/map` uses it | M | 3 | INV → RM? |
| `src/data/**` (24 files; second `httpClient`, 8 ApiClients) | each `*ApiClient` → its feature `api/`; `httpClient` removed | Third HTTP stack | M | 3 | CONS |
| `src/lib/sentry.ts` | `src/infrastructure/monitoring/` | | L | 3 | →I |
| `src/lib/utils.ts` (`cn`) | `src/shared/utils/cn.ts` | | L | 3 | →S |
| `src/utils/logger.ts`, `src/shared/utils/logger.ts` | one: `src/infrastructure/monitoring/logger.ts` | Two loggers | L | 3 | CONS |
| `src/utils/{languageRouting,security,chunkRecovery,perfMode,markdown}.ts` | `src/app/router` (languageRouting), `src/infrastructure/*` | | L | 3 | →I |
| `src/hooks/*` (5) | `src/shared/hooks/`; `useSwipeGesture.ts` RM? (0 importers) | | L | 3 | →S |
| `src/context/HighlightedPropertiesContext.tsx` | `features/map/context/` | Used only by map | L | 3 | →F |
| `src/types/*.d.ts` | KEEP | Ambient types | L | — | KEEP |
| `src/i18n/**` | KEEP; `TranslationContext.tsx` RM? (no provider) | | L | 6 | KEEP / RM? |
| `src/tests/*` (143) | move each test next to its subject when the subject moves; keep cross-cutting tests (`deployWorkflow`, backend/functions contract tests) in `src/tests` | Co-location | L | 3 | →F |

## 5. `src/features/*` (46 folders)

| Current folder | Target feature | Domain | Notes | Risk | Phase | Class |
|---|---|---|---|---|---|---|
| `blog` | `blog` (→ `content` in Phase 3) | Content | **Pilot** | L | 2 | SPLIT (api/) |
| `guides`, `legal` | `content` | Content | | L | 3 | →F |
| `properties`, `property-details`, `comparison`, `rental` | `properties` | Properties | Merge; fixes 3 two-way import pairs | H | 3 | CONS |
| `seller` | `listing-editor` | Properties | `useListingForm.ts` 1,898 LOC → split | H | 3 | SPLIT |
| `saved` | `saved` | Saved & alerts | Batch 1 after the pilot (AppContext) | M | 3 | KEEP + SPLIT |
| `search` | `search` | Search | `PropertyList.tsx` 1,402, `useSearchPage.ts` 1,067 | H | 3 | SPLIT |
| `villas` | `search` (mode) + `market` (destinations) | Search | Imports search 12× | M | 3 | CONS |
| `map` | `map` (generic parts → `shared/map`) | Search & map | 231 files; developments↔map | H | 3 | SPLIT |
| `developments` | `residences` (folder rename optional; URL unchanged) | Residences | 579 files; already close to the target | H | 3 | KEEP (internal domain/data/presentation) |
| `agencies`, `agency-dashboard`, `agents` | `agencies` | Agencies & agents | `agents/queries` duplicates `agents/api` | H | 3 | CONS |
| `credentials`, `onboarding` | `account` | Users | | M | 3 | CONS |
| `auth` | `auth` | Auth | Takes over the session from AppContext | **C** | 3 | SPLIT |
| `pricing`, `subscription`, `payments` | `billing` | Billing | | **C** | 3 | CONS |
| `promotions` | `promotions` | Promotions | | M | 3 | KEEP |
| `promo` | `ad-slots` | Ads | Rename for clarity | L | 3 | →F |
| `messaging`, `conversations`, `inquiries` | `messaging` | Messaging | Two `['conversations']` key roots | M | 3 | CONS |
| `contact` | `messaging` or KEEP | Messaging | | L | 3 | INV |
| `notifications` | `notifications` | Notifications | 4 baseline type errors (`usePushNotifications`) | M | 3 | KEEP |
| `open-houses`, `listing-events`, `auctions` | `open-houses` (listing events) | Properties | Already well structured | L | 3 | CONS |
| `listing-sources` | `listing-feeds` | Feeds | Own `useSocket` → infra | M | 3 | KEEP |
| `market-pages`, `cities`, `valuation`, `calculators` | `market` | Market | `CityDashboard.tsx` 1,399 | M | 3 | CONS |
| `business-directory` | `business-directory` | Directory | Create/Edit forms are near twins (1,275 / 1,322) → share a form | M | 3 | SPLIT |
| `admin` | `admin` | Admin | Composition; hooks inside `components/` move to `hooks/` | M | 3 | SPLIT |
| `analytics`, `view-stats` | `analytics` | Analytics | `view-stats` uses `src/data` | L | 3 | CONS |
| `hints`, `achievements` | `hints` (gamification) | Gamification | | L | 3 | CONS |
| `home` | `home` | Home | Imports 27 features → public APIs only | M | 3 | KEEP |
| `videos`, `room-styler` | `ai-tools` or KEEP | AI | | L | 3 | INV |

## 6. Backend (`backend/src`)

| Current | Destination | Domain | Reason | Risk | Phase | Class |
|---|---|---|---|---|---|---|
| `server.ts` (549) | `server.ts` (composition, shutdown) + `app.ts` (middleware, routers) | app | Ordering bug; no shutdown | H | 1.5 / 4 | SPLIT |
| `routes/articleRoutes.ts`, `newsRoutes.ts`, admin news and articles in `routes/adminRoutes.ts:584-880` | `modules/content/` | Content | **Pilot**; inline DB queries | L | 2 | SPLIT + →module |
| `routes/testimonialRoutes.ts`, `siteContentRoutes.ts`, `ogRoutes.ts`, `sitemapRoutes.ts`, `fileRoutes.ts` + controllers | `modules/content/` | Content/SEO | sitemap and OG are SEO-critical | M | 4 | →module |
| `routes/authRoutes.ts`, `credentialRoutes.ts`, `controllers/authController.ts` (2,875), `credentialController.ts`, `services/refreshTokenService.ts`, `emailVerificationService.ts` | `modules/auth/` | Auth | Token lifecycle (S9) | **C** | 4 | SPLIT |
| `controllers/userController.ts`, `services/userRoleService.ts`, `utils/roleChangePolicy.ts`, `activityLogger` | `modules/users/` | Users | | H | 4 | →module |
| `routes/propertyRoutes.ts`, `favoriteRoutes.ts`, `salesHistoryRoutes.ts`, `measurementRoutes.ts`, `viewingRoutes.ts`, `inquiryRoutes.ts`, `openHouseRoutes.ts` + controllers; `services/{listingLimitService,listingArchiveService,listingCarryoverService,listingQuickActionsService,archivedListingQuery,propertyListing,openHouse,auction,listingEvents,featureMatch,listingAttributes}` | `modules/properties/{listings,favorites,viewings,inquiries,open-houses,...}` | Properties | `propertyController` 2,644 | H | 4 | SPLIT |
| `routes/developmentRoutes.ts`, `developmentDashboardRoutes.ts`, `controllers/development*.ts`, `adminResidence*.ts`, `residenceBillingController.ts`, `residenceOgController.ts`, `services/developments/**` (56) | `modules/residences/` (domain/application/infrastructure/presentation) | Residences | Already service-oriented; fix the 3-file cycle | H | 4 | →module |
| `routes/agency*.ts`, `agentRoutes.ts`, `agentRequestRoutes.ts`, `savedAgentRoutes.ts` + controllers; `services/agencyAttributeSyncService.ts` | `modules/agencies/` | Agencies | `agencyController` 3,629; duplicate join flows; no transactions; S2 | **C** | 1.5 / 4 | SPLIT + CONS |
| `routes/paymentRoutes.ts`, `subscriptionRoutes.ts`, `webhookRoutes.ts`, `productRoutes.ts`, `couponRoutes.ts`, `discountCodeRoutes.ts`, `licenseRoutes.ts`, `bankExportRoutes.ts`, `agencyFeaturedSubscriptionRoutes.ts` + controllers (`payment`, `subscription`, `adminSubscription`, `paysera/appStore/googlePlayWebhook`, `coupon`, …); `services/{subscriptionPaymentService,payseraService,googlePlayService,appStoreService,paymentProviderFactory,bankExportService,trialManagementService,monthlyCouponService}` | `modules/billing/` + `infrastructure/payments/` (provider adapters) | Billing | Transactions; idempotency; S3/S4 | **C** | 1.5 / 4 | SPLIT |
| `controllers/paymentController.ts` Stripe handlers (`createCheckoutSession`, `handleWebhook`, `verifySession`) | — | Billing | Not routed | M | 4 | RM? |
| `controllers/productController.ts` | — (logic already lives in `productRoutes.ts`; move that into `modules/billing`) | Billing | Dead duplicate | L | 4 | RM? |
| `routes/promotionRoutes.ts`, `promotionPlanRoutes.ts`, `adBannerRoutes.ts`, `controllers/promotion/*`, `promotionPlanController.ts`, `adBannerController.ts`, `services/promotion/*`, `workers/promotion/*` | `modules/promotions/` | Promotions | | M | 4 | →module |
| `controllers/promotionController.ts` (1,562) | — | Promotions | 0 importers; `controllers/promotion/*` is live | L | 4 | RM? |
| `routes/conversationRoutes.ts`, `controllers/conversationController.ts`, `sockets/chatSocket.ts`, `services/conversationCleanupService.ts`, `utils/messageFilter.ts` | `modules/messaging/` | Messaging | S8 | M | 4 | →module |
| `routes/notificationRoutes.ts`, `pushRoutes.ts`, `services/pushNotificationService.ts`, `adminNotificationService.ts`, `engagementService.ts` | `modules/notifications/` + `infrastructure/push/` | Notifications | | M | 4 | →module |
| `services/emailService.ts` (6,824), `templates/emailTemplates.ts`, `utils/emailTemplateRenderer.ts`, `seeds/emailConfigSeed.ts`, `controllers/emailConfigController.ts` | `infrastructure/mail/` (provider + queue + renderer) + per-module senders (`modules/<m>/emails.ts`) | Notifications | Three template sources; 48-method class | H | 4 | SPLIT + CONS |
| `services/proBuyerEmailService.ts` | `modules/search/` (hot hours) — duplicate alert functions RM? | Search | Duplicates `propertyAlertsJob` | M | 4 | CONS |
| `routes/savedSearchRoutes.ts`, `savedCityRoutes.ts`, `jobs/propertyAlertsJob.ts` (1,154), `services/aiSearchQuery.ts`, `savedCityService.ts` | `modules/search/` | Search & alerts | S5 (regex in proBuyer) | M | 4 | →module |
| `routes/cityMarketDataRoutes.ts`, `marketPageRoutes.ts`, `cityShowcaseRoutes.ts`, `villaDestinationRoutes.ts`, `neighborhoodInsightsRoutes.ts`, `propertyValuationRoutes.ts` + `services/{cityMarket*,marketPages,officialPriceDataService,economicIndicatorsService,areaPricesService,suburbDataService,zoneDynamicsService,cityShowcaseImportService,city*,wikiImageService,propertyValuationService}` | `modules/market/` | Market | Inline handlers in showcase/villa routes | M | 4 | →module |
| `routes/geocodingRoutes.ts`, `poiRoutes.ts`, `routingRoutes.ts`, `terrainRoutes.ts`, `cadastreRoutes.ts`, `mapProxyRoutes.ts`, `imageProxyRoutes.ts` + `services/{geocodingService,locationLookup,placeAddress,geoDataService,airQualityService,pois,routing,terrain,surroundings,imageProxy}` | `modules/geo/` (thin) + `infrastructure/geo/` (clients) | Geo | | L | 4 | →module |
| `routes/listingSourceRoutes.ts`, `userListingSourceRoutes.ts`, `controllers/{listingSource,userListingSource,importReview}Controller.ts`, `services/{listingAdapters,listingDetector*,listingNormalizerService,listingHtmlEnricher,listingIngestService,listingPreview*,listingRunJobs,importReview*,feedResume,knownListingIds,jobCancellation,backgroundJobs}`, `jobs/listingIngestJob.ts` | `modules/listing-feeds/` (domain/application/infrastructure/presentation) | Feeds | S6; adapter↔detector cycle | M | 4 | →module |
| `routes/analyticsRoutes.ts`, `viewStatsRoutes.ts` + controllers (`viewStatsController` 1,440) | `modules/analytics/` | Analytics | | L | 4 | SPLIT |
| `routes/achievementRoutes.ts`, `gameRewardRoutes.ts` + controllers | `modules/gamification/` | Gamification | | L | 4 | →module |
| `routes/aiRoutes.ts`, `videoRoutes.ts`, `services/{geminiService,videoGenerationService,watermarkService}` | `modules/ai/` + `infrastructure/ai/` (one Gemini SDK) | AI | Two SDKs | M | 4 | CONS |
| `routes/businessListingRoutes.ts`, `controllers/businessListingController.ts`, `businessOgController.ts`, `services/{businessShare,businessCategories}` | `modules/business-directory/` | Directory | | L | 4 | →module |
| `routes/adminRoutes.ts` (1,565) + `controllers/admin*.ts`, `systemSettingsController`, `siteSettingsController`, `activityLogController` | `modules/admin/` (composition; calls module services) | Admin | 28 inline handlers | M | 4 | SPLIT |
| `services/mediaService.ts`, `services/media/*`, `config/r2.ts`, `services/storageAccessPolicy.ts`, `utils/upload.ts`, `utils/mediaUrl.ts` | `infrastructure/storage/` | Media | Shared by every module | M | 4 | →I |
| `services/newsService.ts`, `services/news/*` | `modules/content/` | Content | Pilot | L | 2 | →module |
| `services/indexNow/*`, `middleware/indexNowOnSuccess.ts` | `infrastructure/seo/` | SEO | | L | 4 | →I |
| `middleware/*` (17) | KEEP; `feedConfigValidation`, `paymentValidation`, `propertyValidation`, `developmentAuth`, `agencyDashboardAuth` move into their modules | — | | M | 4 | KEEP / →module |
| `middleware/adminAuth.ts` `requireAdminAccess`, `checkVPNAccess` | INV (decide: enforce correctly or delete) | Admin | S7 | M | 1.5 | INV |
| `middleware/rateLimiter.ts` (in-memory) | merge into the `security.ts` limiters (Redis store) | infra | Two limiter systems | M | 4 | CONS |
| `utils/*` (44) | generic (`logger`, `escapeRegex`, `idObfuscation`, `validateParams`, `withOptionalTransaction`, `ssrfGuard`, `jwt`, `cookieUtils`) → `shared/`; domain (`featuredSubscriptionUtils`, `licenseValidation`, `roomStyleLimits`, `scoringUtils`, `statsUpdater`, `constructionStatus`) → modules | — | | L | 4 | →S / →module |
| `cron/index.ts`, `jobs/*` (13), `workers/*` (8) | `workers/` (scheduling) + job bodies as module service functions | — | Lock, start order | H | 4 | SPLIT |
| `jobs/dailyActivityReportJob.ts` `initDailyActivityReportJob` | — (keep `triggerDailyReportManually`) | Admin | Never called | L | 4 | RM? |
| `sockets/propertySocket.ts` | `modules/properties/realtime.ts` + `infrastructure/realtime` | Properties | Broadcast scope (S8) | M | 4 | →module |
| `models/*` (75) | KEEP until Phase 4, final batch; then `modules/<m>/models/` with shims; **model names unchanged** | — | 98 importers of User | M | 4 | KEEP → INV |
| `models/hooks/surroundingsWarmup.ts` | `modules/properties` post-save subscriber | Properties | Model→service dependency | L | 4 | →module |
| `config/*` (20) | KEEP (`r2.ts` → infra) | — | | L | — | KEEP |
| `scripts/*` (50), `seeds/*`, `migrations/*`, `backend/scripts/seedCityData.ts` | KEEP; review the one-off scripts later | — | | L | 6 | INV |
| `src/tests/*.test.ts` (4) | `src/__tests__/subscription/` (or extend `testMatch`) | Billing | Never run | M | 2 | →tests |
| `backend/*.whl`, `check-agencies.js`, `package.test.json` | — | — | Stray files | L | 6 | RM? |
| `backend/CLAUDE.md` | rewrite with the backend rules from DEPENDENCY_RULES §2 | docs | Generic React content | L | 6 | SPLIT |

## 7. Edge, scripts, infra

| Current | Destination | Reason | Risk | Phase | Class |
|---|---|---|---|---|---|
| `functions/**` | KEEP; types from `contracts/` (Phase 5); own `tsconfig` | Production SEO edge | H | 5 | KEEP |
| `scripts/prerender.mjs` + `scripts/lib/*` | KEEP; its imports of `src/features/guides/data/*` and `market-pages/utils/*` must follow moves (or read from `contracts/`/`shared`) | Build-time contract | H | 3 | KEEP + INV |
| `public/**` | KEEP | PWA, headers | M | — | KEEP |
| `Dockerfile`, `backend/Dockerfile`, `docker-compose*.yml`, `docker/nginx` | KEEP; fix the local compose port (5173 → 3000) | | L | 6 | KEEP |
| `.github/workflows/ci.yml` | add test jobs, fix the type-check step | Quality gate | M | 2 | SPLIT |
| `.github/workflows/deploy.yml` | KEEP (optionally gate on tests, which needs approval) | | M | 2 | KEEP |
| `e2e/*` | KEEP; add specs for blog (pilot), saved, billing as phases progress | | L | 2+ | KEEP |
| `docs/architecture/{ARCHITECTURAL_REVIEW,BACKEND_ARCHITECTURE,FOLDER_STRUCTURE,FRONTEND_ARCHITECTURE,REFACTORING_PLAN}.md` | superseded banner (done); delete in Phase 6 after approval | Stale | L | 6 | RM? |
