# Backend Module Inventory

What each module in `backend/src/modules/` owns. Every endpoint, collection and scheduled job has exactly
one owner. Generated from the code on 2026-12-24; the tables show direct imports, tests excluded.

- **Uses (functions)**: imports of another module's `index.ts` (or `module.ts`, for `administration`).
- **Reads collections of**: imports of another module's `models.ts`, the debt described in
  [DEPENDENCY_RULES.md](DEPENDENCY_RULES.md).

The admin panel's endpoints (`/api/admin/*`) are listed in one table, `administration/presentation/adminRoutes.ts`;
their handlers live in the module that owns the data.

### administration
The admin panel's route table and its overview, users, settings screens; which permission each admin address needs
(`domain/adminRoutePermissions.ts`, `requireAdminPermission`). Owns no collection.

| | |
|---|---|
| Size | 17 files, 2,795 lines; layers: application, presentation |
| Entries | `module.ts` |
| Endpoints under | `/api/admin` |
| Collections (models) | none |
| Scheduled jobs | none |
| Uses (functions) | billing, business-directory, content, geo, market, media, notifications, promotions, properties, residences, users, valuation |
| Reads collections of | agencies, billing, messaging, notifications, properties, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### agencies
Agencies, agents, membership, join requests, invitations, agent requests, scores, licences and credentials, agency dashboard.
Who may do what in an agency is `shared/authorization/agencyPolicy.ts`; the dashboard's scope is `presentation/dashboardScope.ts`.
`index.ts` also offers `memberAgencyOf`, `withoutMemberFields`, the invitation-code readers and `requireAgencyManager`.

| | |
|---|---|
| Size | 48 files, 10,246 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/agencies`, `/api/agency-dashboard`, `/api/agency-join-requests`, `/api/agents`, `/api/agent-requests`, `/api/license`, `/api/credentials` |
| Collections (models) | `Agency`, `AgencyJoinRequest`, `Agent`, `AgentRequest` |
| Scheduled jobs | score refresh (`0 3 * * 1`) |
| Uses (functions) | billing, geo, media, notifications, properties, residences, valuation |
| Reads collections of | billing, market, messaging, notifications, properties, users |
| Tests in the module | 4 files (more in `backend/src/__tests__/`) |

### ai
Descriptions, chat, search by sentence, photo restyling (Gemini or Cloudflare), neighbourhood insights, listing videos;
the Claude client with its monthly spend guard (`infrastructure/spendGuard.ts`).

| | |
|---|---|
| Size | 28 files, 3,924 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `module.ts` |
| Endpoints under | `/api/neighborhood-insights`, `/api/ai`, `/api/videos` |
| Collections (models) | ClaudeSpend |
| Scheduled jobs | none |
| Uses (functions) | billing, media, users |
| Reads collections of | billing, properties, property-feeds, residences, users |
| Tests in the module | 3 files (more in `backend/src/__tests__/`) |

### analytics
Activity tracking, view statistics, statistics emails.

| | |
|---|---|
| Size | 15 files, 2,908 lines; layers: domain, application, infrastructure, presentation |
| Entries | `models.ts`, `module.ts` |
| Endpoints under | `/api/view-stats`, `/api/analytics` |
| Collections (models) | `Analytics`, `PageView` |
| Scheduled jobs | weekly statistics emails (`0 9 * * 1`) |
| Uses (functions) | notifications, users |
| Reads collections of | agencies, billing, messaging, properties, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### billing
Plans, payments, entitlements (`resolvePlanLimit`: an account's monthly AI limits), webhooks, bank exports, trials.
Prices are worked out on the server in cents (`domain/money`, `domain/quote`); every checkout is a stored `PaymentOrder`;
store purchases are checked with Apple and Google (`storeController`). The coupon, discount-code and featured-agency
collections are still billing's; their rules and routes are in promotions.

| | |
|---|---|
| Size | 74 files, 16,123 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/payments`, `/api/subscriptions`, `/api/webhooks`, `/api/products`, `/api/bank-exports`, `/api/coupons`, `/api`, `/api/discount-codes` |
| Collections (models) | `AgencyFeaturedSubscription`, `BankExport`, `DiscountCode`, `MonthlyCouponDelivery`, `PaymentRecord`, `Product`, `PromotionCoupon`, `Subscription`, `SubscriptionEvent` |
| Scheduled jobs | expiring subscriptions check (`0 10 * * *`); expired subscriptions update (`0 * * * *`); user subscription expiry (`0 */6 * * *`); agency subscription expiry (`0 3,9,15,21 * * *`); subscription renewal reminders (`0 9 * * *`); monthly coupon refresh (`0 9 1 * *`) |
| Uses (functions) | notifications, residences |
| Reads collections of | agencies, users |
| Tests in the module | 3 files (more in `backend/src/__tests__/`) |

### business-directory
Business listings of the directory.

| | |
|---|---|
| Size | 12 files, 1,682 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/business-listings` |
| Collections (models) | `BusinessListing` |
| Scheduled jobs | none |
| Uses (functions) | media, residences, valuation |
| Reads collections of | users |
| Tests in the module | 1 files (more in `backend/src/__tests__/`) |

### content
News, articles, testimonials, site content.

| | |
|---|---|
| Size | 25 files, 1,865 lines; layers: domain, application, infrastructure, presentation |
| Entries | `models.ts`, `module.ts` |
| Endpoints under | `/api/site-content`, `/api/news`, `/api/articles`, `/api/testimonials` |
| Collections (models) | `Article`, `News`, `SiteContent`, `Testimonial` |
| Scheduled jobs | news fetch (`20 */4 * * *`); news cleanup (`0 3 * * *`) |
| Uses (functions) | media, properties |
| Reads collections of | market |
| Tests in the module | 4 files (more in `backend/src/__tests__/`) |

### gamification
Achievements and game rewards.

| | |
|---|---|
| Size | 5 files, 781 lines; layers: presentation |
| Entries | `module.ts` |
| Endpoints under | `/api/game-rewards`, `/api/achievements` |
| Collections (models) | none |
| Scheduled jobs | none |
| Uses (functions) | billing |
| Reads collections of | agencies, billing, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### geo
Geocoding, places nearby, routes, terrain, cadastre and map proxies, city boundaries.

| | |
|---|---|
| Size | 58 files, 5,066 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `module.ts` |
| Endpoints under | `/api/geocoding`, `/api/pois`, `/api/measurements`, `/api/cadastre`, `/api/routing`, `/api/terrain`, `/api/map` |
| Collections (models) | `CityGeoData`, `NeighbourhoodFacts` |
| Scheduled jobs | none |
| Uses (functions) | nothing |
| Reads collections of | users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### identity
Sign-up, sign-in, sessions, tokens, OAuth, password reset, email verification.
`index.ts`: `authenticateToken`, `isCurrentSession`, `isSessionAlive`, `startSession`, `endAllSessions`, `requireRecentPassword`.
It reads the account collection through `infrastructure/accounts.ts`, which the composition root fills with the users
module's model (`setAccountModel`); request sign-in reaches it through `infrastructure/security/accountAuthenticator`.

| | |
|---|---|
| Size | 21 files, 4,499 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `module.ts` |
| Endpoints under | `/api/auth` |
| Collections (models) | none |
| Scheduled jobs | none |
| Uses (functions) | agencies, billing, media, notifications, users |
| Reads collections of | agencies, billing, properties, users |
| Tests in the module | 1 files (more in `backend/src/__tests__/`) |

### market
City market data, prices, market pages, digest emails, city photos, villa destinations.

| | |
|---|---|
| Size | 58 files, 9,268 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/villa-destinations`, `/api/city-showcase`, `/api/cities`, `/api/market-pages`, `/api/market-prices` |
| Collections (models) | `CityMarketData`, `CityMarketDigestRun`, `CityMarketSnapshot`, `CityPriceQuarter`, `CityShowcase`, `SuburbData`, `VillaDestination` |
| Scheduled jobs | city market digest (`0 9 2 * *`) |
| Uses (functions) | ai, geo, media, notifications, properties, saved-items |
| Reads collections of | media, properties, saved-searches, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### media
Uploads, file records, retention, image proxy, access to files.

| | |
|---|---|
| Size | 27 files, 3,930 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/files`, `/api/image-proxy` |
| Collections (models) | `FileRecord`, `MediaAsset` |
| Scheduled jobs | temp image cleanup (`30 3 * * *`); media retention (`15 4 * * *`) |
| Uses (functions) | nothing |
| Reads collections of | agencies, business-directory, properties, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### messaging
Conversations, messages, inquiries, open connections (`presentation/setupRealtime.ts`: sign-in, private rooms, limits).

| | |
|---|---|
| Size | 12 files, 2,233 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/conversations`, `/api/inquiries` |
| Collections (models) | `Conversation`, `Inquiry`, `Message` |
| Scheduled jobs | none |
| Uses (functions) | media, notifications, properties, users |
| Reads collections of | agencies, properties, users |
| Tests in the module | 1 files (more in `backend/src/__tests__/`) |

### notifications
Emails, push, in-app notifications, admin alerts, email texts, site and system settings.

| | |
|---|---|
| Size | 49 files, 12,957 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/notifications`, `/api/push` |
| Collections (models) | `EmailConfig`, `Notification`, `PushSubscription`, `SiteSettings`, `SystemSettings` |
| Scheduled jobs | none |
| Uses (functions) | nothing |
| Reads collections of | properties, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### promotions
Listing promotions, promotion plans, ad banners; coupons, discount codes and featured agencies (routes, rules,
the featured placement jobs in `application/promotionJobs.ts`).

| | |
|---|---|
| Size | 25 files, 3,482 lines; layers: domain, application, infrastructure, presentation |
| Entries | `models.ts`, `module.ts` |
| Endpoints under | `/api/promotions`, `/api/promotion-plans`, `/api/promo-slots`, `/api/ad-banners` |
| Collections (models) | `AdBanner`, `Promotion`, `PromotionPlan` |
| Scheduled jobs | none |
| Uses (functions) | media |
| Reads collections of | agencies, billing, properties, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### properties
Listings: create, edit, search, map, clusters, status, price history, archive, the listing socket.

| | |
|---|---|
| Size | 72 files, 7,945 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/properties`, `/api/sales-history` |
| Collections (models) | `ArchivedListing`, `PriceHistory`, `Property`, `PropertyStats`, `SalesHistory` |
| Scheduled jobs | rental expiry check (`45 * * * *`) |
| Uses (functions) | billing, geo, media, notifications, users, visits |
| Reads collections of | agencies, users |
| Tests in the module | 8 files (more in `backend/src/__tests__/`) |

### property-feeds
Import of listings from other sites: detection, reading, normalising, duplicates, review queue.

| | |
|---|---|
| Size | 97 files, 12,609 lines; layers: domain, application, infrastructure, presentation |
| Entries | `models.ts`, `module.ts` |
| Endpoints under | `/api/admin/listing-sources`, `/api/listing-sources` |
| Collections (models) | `DeferredListing`, `FeedImportQueueItem`, `FeedPageCache`, `ImportedListingDraft`, `ListingSource`, `ListingSourceTermsAcceptance` |
| Scheduled jobs | listing ingest (`30 */6 * * *`); deferred listing replay (`15 * 1 * *`) |
| Uses (functions) | billing, geo, media, properties |
| Reads collections of | properties, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### residences
New developments: buildings, floors, units, scenes, claims, passes and codes.

| | |
|---|---|
| Size | 106 files, 13,682 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/dashboard/developments`, `/api/developments` |
| Collections (models) | `AgencyResidenceYear`, `Development`, `DevelopmentAuditLog`, `DevelopmentBuilding`, `DevelopmentClaim`, `DevelopmentEntrance`, `DevelopmentFloor`, `DevelopmentFollow`, `DevelopmentMembership`, `DevelopmentScene`, `DevelopmentUnit`, `ResidencePurchase` |
| Scheduled jobs | residence billing (`7 8 * * *`) |
| Uses (functions) | media, notifications |
| Reads collections of | agencies, billing, business-directory, messaging, properties, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### saved-items
Saved homes, agents, agencies and cities.

| | |
|---|---|
| Size | 16 files, 972 lines; layers: application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/favorites`, `/api/saved-agents`, `/api/saved-cities`, `/api/agency-favorites` |
| Collections (models) | `AgencyFavorite`, `Favorite`, `SavedAgent`, `SavedCity` |
| Scheduled jobs | none |
| Uses (functions) | properties, users |
| Reads collections of | agencies, market, properties, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### saved-searches
Saved searches and their alerts.

| | |
|---|---|
| Size | 25 files, 2,145 lines; layers: domain, application, infrastructure, presentation |
| Entries | `models.ts`, `module.ts` |
| Endpoints under | `/api/saved-searches` |
| Collections (models) | `PropertyAlert`, `SavedSearch` |
| Scheduled jobs | instant property alerts (`*/15 * * * *`); daily property alerts (`0 8 * * *`); weekly property alerts (`0 8 * * 0`); price drop alerts (`30 * * * *`); pro buyer hot hours (`0 * * * *`) |
| Uses (functions) | geo, notifications, properties, users |
| Reads collections of | agencies, notifications, properties, saved-items, users |
| Tests in the module | 3 files (more in `backend/src/__tests__/`) |

### seo
Sitemaps, robots.txt, share previews.

| | |
|---|---|
| Size | 10 files, 1,033 lines; layers: domain, presentation |
| Entries | `module.ts` |
| Endpoints under | `/`, `/api/og` |
| Collections (models) | none |
| Scheduled jobs | none |
| Uses (functions) | business-directory, market, properties, residences |
| Reads collections of | agencies, content, properties |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### uploads
Every file that comes in (from main's security phase 5): `acceptFile(kind, field)` / `acceptFiles(kind, field, max)`
read it in memory, check its real type by its first bytes and its size per kind (`domain/uploadPolicies.ts`), refuse
PDFs with active parts, and pass it to an optional scanner (`setUploadScanner`). Used by administration, agencies, ai,
business-directory, content, identity, media, messaging, properties and residences; replaces `middleware/upload.ts`.

| | |
|---|---|
| Size | 7 files, 164 lines; layers: domain, application, presentation |
| Entries | `index.ts` |
| Endpoints under | none of its own |
| Collections (models) | none |
| Scheduled jobs | none |
| Uses (functions) | none |
| Reads collections of | none |
| Tests in the module | 1 file |

### users
The user record, activity patterns, activity counters, the monthly AI quotas (`withMonthlyQuota`, `readQuota`).

| | |
|---|---|
| Size | 10 files, 2,028 lines; layers: domain, application, infrastructure |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | none of its own |
| Collections (models) | `User` |
| Scheduled jobs | activity pattern cleanup (`0 0 * * *`) |
| Uses (functions) | notifications |
| Reads collections of | agencies, messaging, properties |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

### valuation
Property valuations, seller requests, referrals.

| | |
|---|---|
| Size | 57 files, 5,403 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `models.ts`, `module.ts` |
| Endpoints under | `/api/valuations/v2`, `/api/seller-requests`, `/api/referrals`, `/api/valuations` |
| Collections (models) | `AgentReferral`, `BacktestReport`, `MarketTransaction`, `PropertyValuation`, `ReferralAuditLog`, `ReferralParticipant`, `ReferralPricingRuleModel`, `SellerRequest`, `ValuationAlert`, `ValuationFeedback`, `ValuationMarketConfig`, `ValuationRunV2` |
| Scheduled jobs | none |
| Uses (functions) | ai |
| Reads collections of | agencies, market, messaging, properties, users |
| Tests in the module | 5 files (more in `backend/src/__tests__/`) |

### visits
Viewings, open houses, auctions.

| | |
|---|---|
| Size | 21 files, 1,826 lines; layers: domain, application, infrastructure, presentation |
| Entries | `index.ts`, `module.ts` |
| Endpoints under | `/api/viewings`, `/api/open-houses` |
| Collections (models) | `OpenHouse`, `Viewing` |
| Scheduled jobs | open house reminders (`*/15 * * * *`) |
| Uses (functions) | notifications |
| Reads collections of | properties, saved-items, users |
| Tests in the module | 0 files (more in `backend/src/__tests__/`) |

## Workers and start-up tasks
Not cron jobs of a module's `*Jobs.ts`, but started by `app/`:

| What | Module | Started by |
|---|---|---|
| Subscription expiration worker | billing | `registerWorkers` |
| Reconciliation worker (only with `ENABLE_RECONCILIATION=true`) | billing | `registerWorkers` |
| Trial reminders and expiry, and clearing expired refresh tokens | billing, identity | `registerWorkers` |
| Monthly listing counter reset | billing | `registerWorkers` |
| Promotion refresh | promotions | `registerWorkers` |
| City market data update (1st and 15th) | market | `registerWorkers` |
| Property statistics (hourly) | properties | `registerJobs` |
| Featured cities: remove duplicates, add missing | market | `connectDatabase` |
| Cloudinary to R2 move (only with `MEDIA_MIGRATE_ON_START=true`) | media | `connectDatabase` |
| Agent and agency score backfill | agencies | `scheduleScoreBackfill` |
| Google Play and App Store clients, web push | billing, notifications | `initializeProviders` |
