# Dependency Analysis — BalkanEstateAI

> Phase 1 deliverable.
> - **Frontend method:** a static import graph over 2,148 source files, with aliases resolved as in `vite.config.ts`. 6 imports did not resolve: 2 `?raw` imports and 4 commented-out barrel lines. Counts are import *statements* unless marked as files.
> - **Backend method:** an import graph over `backend/src` (tests and scripts excluded).
> - madge and dependency-cruiser are **not** installed, so these numbers come from scripts written for this audit. Phase 3 can make them repeatable (see [DEPENDENCY_RULES.md](DEPENDENCY_RULES.md)).

## 1. Frontend: legacy root ↔ `src/`

```mermaid
flowchart LR
  subgraph ROOT[Legacy root]
    T[types.ts]
    C[constants.ts / constants/]
    CMP[components/]
    CFG[config/]
    U[utils/]
    CTX[context/AppContext]
    SVC[services/apiService<br/>socketService]
  end
  subgraph SRC[src/]
    APP[src/app]
    FEAT[src/features]
    SH[src/shared]
    SCMP[src/components]
  end
  FEAT -->|148 types<br/>136 constants<br/>110 config<br/>87 utils| ROOT
  FEAT -->|71| CTX
  FEAT -->|56| SVC
  SH -->|16 files| ROOT
  CMP -->|48| FEAT
  CTX -->|4| APP
  CTX --> SVC
  APP --> CMP
```

**Reading:** the arrows go both ways, so the two trees form one strongly-connected block at folder level. Every Phase 3 move needs a re-export shim at the old path until its importers reach 0.

## 2. Frontend: feature coupling

Totals: 232 cross-feature import statements in 127 files, covering 114 distinct feature pairs.

| Most imported features (importer files) | | Features that import the most others | |
|---|---|---|---|
| developments | 35 | home | 27 |
| search | 30 | villas | 21 |
| property-details | 23 | property-details | 19 |
| properties | 19 | rental | 19 |
| map | 18 | agents | 16 |
| promo | 13 | | |

```mermaid
flowchart LR
  map <-->|12 / 5| developments
  rental -->|12| search
  villas -->|12| search
  admin -->|7| developments
  agents -->|5| credentials
  home -->|5| business-directory
  search -->|5| property-details
  property-details <-->|4 / 3| rental
  business-directory <-->|4 / 1| developments
  agency-dashboard <-->|4 / 1| agencies
  agents <-->|2 / 1| agencies
  developments <--> seller
  listing-sources <--> seller
  search <--> seller
  properties <--> saved
  listing-events <--> properties
  listing-events <--> property-details
  guides <--> market-pages
```

### Pairs that import each other (12)

| Pair | Likely fix [R] |
|---|---|
| developments ↔ map | Map primitives that developments uses (markers, camera, terrain) → `shared/map`; developments-specific map layers stay in developments |
| property-details ↔ rental | Merge into the `properties` domain (rental is a listing mode, not a domain) |
| business-directory ↔ developments | Extract the shared "profile card / builder profile" contract into a public API in `developments/index.ts` |
| agencies ↔ agency-dashboard, agencies ↔ agents | One `agencies` domain with public, dashboard and agents sub-modules |
| developments ↔ seller, listing-sources ↔ seller, search ↔ seller | `seller` (the listing form) depends on others; the reverse imports are leaked helpers to move to `shared` or the owning feature |
| properties ↔ saved, listing-events ↔ properties/property-details | Saved, listing-events and properties sit in one property cluster; use public APIs |
| guides ↔ market-pages | Shared country metadata → `shared/places` |

### Shared folders that depend on features (rule violations)

| File | Imports | Fix [R] |
|---|---|---|
| `src/components/property/PropertyContact.tsx` | calculators, rental ×3, inquiries, open-houses | Move into `features/properties` |
| `src/components/property/PropertyGallery.tsx` | `features/promo/Slot` | Inject the slot as a prop or render it from the page |
| `src/components/property/SimilarProperties` | `features/property-details/PropertyCard` (and property-details imports `src/components/property`: a cycle) | Move into `features/properties` |
| `src/components/map/MapPropertyMarker.tsx` | `features/map/utils` | Move into `features/map` |
| `src/shared/components/NotificationCenter.tsx` | `services/socketService` (legacy) | Move into `features/notifications` |

## 3. Frontend: file-level cycles (Tarjan SCC)

| Cycle | Kind |
|---|---|
| `shared/types/property.types.ts` ↔ `shared/property/typeAttributes.ts` | Types only |
| `promo/components/NetworkFill.tsx` ↔ `promo/components/Slot.tsx` | Types only |
| `admin/components/AdminSidebar.tsx` ↔ `admin/components/AdminLayout.tsx` | Types only |
| `map/components/GoogleMapControls.tsx` ↔ `map/components/mobile-controls/MobileMapControls.tsx` | Types only |
| `listing-sources/context/ListingIngestProgressContext.tsx` ↔ `listing-sources/utils/importJobSession.ts` | One side imports types only |
| ~~`developments/components/scene/editor/useLinkOptions.ts` → `UnitTargetPicker.tsx` → `RegionInspector.tsx` → back~~ | Fixed in P3-B7c: `LinkOptions` moved into `useLinkOptions` (it was a type-only import) |

None of these is severe. The type-only cycles disappear when the types move to a `types.ts` that neither file depends on.

## 4. Frontend: import style

| Style | Statements |
|---|---|
| `./` | 2,455 |
| `@/src/...` | 1,874 |
| `../` (1–2 levels) | 1,479 |
| `@/<name>` (root or `src` alias) | 1,135 |
| `../../../` or deeper | **395 in 179 files** (including `'../../../../types'` ×45, `'../../../../../types'` ×7, mostly in developments) |

- Two spellings for the same targets: `@/src/shared` (812) vs `@/shared` (203); `@/src/features` (324) vs `@/features` (9).
- 143 files use `@/src/`, `@/x` and `../` together.
- Resolution differs: `tsconfig.json` `"@/*": ["./*","./src/*"]` tries the root first, while `vite.config.ts` maps `@/hooks`, `@/lib` and others explicitly to `src/`.

**[R]**
1. Adopt `@/` for `src/` only, once the root folders have moved.
2. Keep `@/src/...` working as an alias during the transition; it is the most common spelling, so a codemod at the end is safer than an early flag day.
3. Inside a feature, use relative imports for files that are no more than two levels away.

## 5. Backend: layers and hubs

```mermaid
flowchart TB
  R[routes/ 65] --> C[controllers/ 91]
  R -.->|inline DB queries:<br/>adminRoutes, productRoutes,<br/>articleRoutes, newsRoutes …| M
  C --> S[services/ 222]
  C -->|74 of 91 controllers| M[models/ 75]
  S --> M
  C -->|sendServiceError ×10| C
  J[cron/ jobs/ workers/] --> S
  J -->|cron/index.ts:172-228| M
  M -.->|models/hooks/surroundingsWarmup| S
  SK[sockets/] --> M
  C --> SKI[utils/socketInstance]
  S --> SKI
  MW[middleware/] --> M
  ALL[(everything)] --> L[utils/logger · 190]
```

Most-imported files: `utils/logger` (190), `models/User` (98), `models/Property` (60), `utils/validateParams` (52), `middleware/auth` (47), `utils/idObfuscation` (43), `models/Agency` (37), `services/emailService` (25), `services/developments/developmentService` (25), `services/mediaService` (24).

Services that import the most other services: `services/developments/unitAdminService.ts` (13), `listingAdapters/HtmlScrapeAdapter.ts` and `JsonLdAdapter.ts` (10 each), `JsonFeedAdapter.ts` (9).

Backend cycles:
- `services/developments/developmentService.ts` ↔ `builderProfile.ts` ↔ `residenceProfile.ts`
- `services/listingAdapters/sitemap.ts` ↔ `services/listingDetectorService.ts`

## 6. Domain-level dependencies (frontend and backend combined)

```mermaid
flowchart LR
  auth[Auth & Users]
  billing[Billing<br/>subscriptions · payments · products · coupons]
  props[Properties<br/>listings · details · seller · saved · open houses]
  search[Search & Map]
  res[Residences]
  ag[Agencies & Agents]
  feeds[Listing feeds]
  msg[Messaging & Notifications]
  promo[Promotions & Ads]
  market[Market pages & Cities]
  content[Blog · News · SEO]
  admin[Admin]
  geo[Geo infra]
  media[Media / R2]
  ai[AI tools]

  props --> auth
  props --> media
  props --> geo
  search --> props
  search --> geo
  res --> props
  res --> ag
  res --> billing
  res --> media
  ag --> auth
  ag --> billing
  billing --> auth
  promo --> billing
  promo --> props
  feeds --> props
  feeds --> ag
  msg --> auth
  msg --> props
  market --> props
  ai --> props
  content --> media
  admin --> props
  admin --> ag
  admin --> billing
  admin --> content
  admin --> feeds
```

**Reading:**
- `auth`, `media` and `geo` are leaves that everything depends on, so they become `shared` or `infrastructure` contracts.
- `props` is the hub.
- `admin` depends on almost every domain. **[R]** Admin should become a *composition* module that calls each domain's service. It should not own queries (today `adminRoutes.ts` queries models inline).
- `content` (blog/news) depends only on media, which is why it is the pilot (see [PILOT_FEATURE_PROPOSAL.md](PILOT_FEATURE_PROPOSAL.md)).

## 7. Issues with migration impact

| Issue | Files and symbols | Severity | Migration risk |
|---|---|---|---|
| Two trees that import each other | §1 | High | Medium: shims make each move safe |
| `src/components/property` ↔ `features/property-details` cycle | `SimilarProperties`, `PropertyContact`, `PropertyGallery` | Medium | Medium: these render on the money page (property detail) |
| Controllers importing a controller | `controllers/developmentController.ts:53 sendServiceError` ×10 | Low | Low |
| Admin as a dependency hub | `routes/adminRoutes.ts`, `controllers/adminController.ts`, `features/admin` (130 files) | Medium | Medium: migrate admin last, per domain |
| Model → service dependency | `models/hooks/surroundingsWarmup.ts` | Low | Low |
| Mixed alias spellings | §4 | Low | Low with a codemod |
