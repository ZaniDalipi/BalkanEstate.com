# BalkanEstateAI — Architecture

## System Overview

```
Browser
  └── React SPA (Vite)
        ├── React Router 7 (the URL decides the page)
        ├── TanStack Query (server data) · nuqs (search filters in the URL) · Zustand (UI)
        ├── AppContext (useReducer — session, user data, modals)
        ├── react-i18next (10 languages, prefixed in the URL)
        └── Feature modules
              └── HTTP / WebSocket
                    └── Express API (Node.js)
                          └── MongoDB (Mongoose)
                                └── Cloudinary (image CDN)
```

---

## Frontend Architecture

### Feature-Sliced Design
Code is organised by **feature**, not by type. Each feature owns its components, hooks, and API calls.

```
src/features/
├── property-details/     # Single property view (orchestrator page)
├── properties/           # List views, search, hooks
├── rental/               # Rent-specific modals and calculators
├── messaging/            # Real-time inbox
├── agents/               # Agent profiles and directory
├── home/                 # Homepage sections
├── calculators/          # Mortgage & affordability
└── ...

src/components/property/  # Shared property UI (used by multiple features)
├── PropertyGallery.tsx   # Image carousel + video + street view
├── PropertyInfo.tsx      # Stats grid + description + amenities
├── PropertyContact.tsx   # Seller sidebar (desktop) + contact actions
├── PropertyPhotos.tsx    # Thumbnail strip
├── PhotoSpotMarker.tsx   # Camera + view cone drawn on a floor plan
├── PropertyMapLink.tsx
└── NeighborhoodInsights.tsx
```

### Code Organisation: Small Files, One Job Each
Inside a feature, every file has one concern, so it can be read, tested and
changed on its own:

| Kind | Holds | Example |
|------|-------|---------|
| `utils/*.ts` | pure logic, unit-tested without rendering | `budgetMatch.ts`: parse a budget, find bargains |
| `hooks/use*.ts` | server data (TanStack Query), state, effects | `useLocationPrice`, `usePanZoom` |
| `components/**/use*.ts` | one component group's state or flow | `useFlyToUnit`: the explorer's guided trip |
| `components/**/*.tsx` | rendering only, ~150 lines at most | `BudgetPanel`, `BudgetPickCard`, `StageTopBar` |

- When a component grows past ~150 lines, split it along a real seam: a bar,
  an overlay or a card becomes a sub-component, and derived data or a
  multi-step flow becomes a hook.
- A group of more than two related files gets its own folder
  (`explorer/budget/`, `inventory/import/`).
- Reuse shared types, helpers and style constants instead of near-copies.

The working rules (validation, translations, tests) are in [`CLAUDE.md`](CLAUDE.md).

### Routing
The URL is the only record of which page is on screen. React Router renders
the route that matches it; nothing else decides the page.

```
src/app/router/
├── paths.ts          # every in-app URL, built by one function each
├── navigation.ts     # navigate() · goBack() · localizePath() · changeLanguage()
├── routes.tsx        # the route table (under /:lang) → page components
├── routeElements.tsx # language gate, detail-page loaders, guards, redirects
└── useRouteView.ts   # which view / detail page is showing (from route handles)
```

- **Navigate with `navigate(paths.x())`.** It adds the language prefix and
  records the page-transition direction. Never call `history.pushState`, and
  never keep "which page" in state. It works outside React too (AppContext's
  auth flows use it).
- **Pages read their own ids and tabs** with `useParams()`: `/agents/:agentId`,
  `/account/:tab`, `/admin/:section`, `/explore-cities/:city/:country`.
- **Pass data a page can show at once as navigation state**, e.g.
  `navigate(paths.property(id), { state: { property } })`. The page must still
  load it itself: a reload or a shared link carries no state (`PropertyRoute`,
  `AgencyRoute` and `ListingEditorRoute` do both).
- **Every page lives under `/:lang`.** A URL without a language (`/agents/12`,
  an old email link) is redirected by `LanguageGate` to the preferred one;
  switching language (`changeLanguage`) is a navigation to the same page under
  the new prefix, so the UI language and the URL can never disagree.
- **Each route's `handle` names its view** (`view`, `detail`, `noindex`). The
  layout reads it through `useRouteView()` for the sidebar highlight, page
  title, ad targeting and `noindex`.
- **Query strings that mirror live UI state** (filters, a map viewport) are
  rewritten with `replaceQueryString()`, which does not re-render the tree.
- `navHistory.ts` sits underneath the router on `window.history`: back/forward
  direction and per-entry scroll restoration.
- **Page changes on phones and tablets** (`src/app/navigation/pageCover/`).
  The tap puts up a plain white screen with the blue circle (`PageCover`); the
  next page then appears once, complete. Nothing slides, flies or fades.
  - `usePageCover` starts it when the router moves to another screen
    (`screenKey`), before the page itself is rendered, so the tap is answered
    at once. Filters, tabs, sheets (`inPage`) and language switches keep the
    page in view.
  - It ends (`coverDone`) when nothing in view is still loading: no photo, no
    shimmer (`pageInViewReady`), and the layout and scroll position have stopped
    changing (`pageLayout`), after at least 500ms. Requests for parts out
    of view hold it 600ms at most. A page still loading 3s after it arrived
    shows itself with its own placeholders; one that never arrives gives the
    old page back after 10s.
  - A page must arrive complete: no entrance animations of its own on phones.
    The gallery shows the tapped card's copy of the photo (`tappedCopyOf`)
    until its larger one has loaded.
  - Every way back looks the same: the app's buttons and swipe, and the
    browser's own button and gesture.
  - Desktops keep the old page until the new one fades in (`.be-page-fade`).
- **Guards** (`routeElements.tsx`): `SignedInRoute` and `AdminRoute` keep
  signed-out users out; `SignedOutRoute` wraps `/login` and `/register`, so a
  signed-in user who opens them is sent to the last page they had open
  (`lastPage.ts`, per tab), else home. The session is restored before any route
  renders, so guards can trust `isAuthenticated`.
- **Signing in returns to where the user was.** The sign-in window remembers the
  page it opened over (`authReturn.ts`), and `returnAfterSignIn()` goes back
  there after email, sign-up and Google/Apple sign-in, or stays put when the
  user is already on it.
- **Signing in also finishes what the user asked for.** A button that needs an
  account (follow a residence, reimagine a photo, send a drawing) goes through
  `useContinueAfterSignIn` (`src/features/auth/hooks`): it remembers the action,
  opens the sign-in window and carries on once the user is signed in, also when
  that meant leaving the page for Google or Apple. Closing the window forgets it.
  A cancelled Google/Apple sign-in goes back to the same page without the
  action. The verification email opens in a new tab, so `carryAuthReturn()` /
  `pickUpAuthReturn()` hand the page and the action over to that tab.
- **Saved-search emails open their search.** They link to
  `/saved-searches/:searchId` (`savedSearchUrl` on the backend), which opens
  that search with its map. A signed-out visitor gets the sign-in window first
  (`useSignInOnArrival`) and comes back to it.

To add a page: a builder in `paths.ts`, a lazy import and a route in
`routes.tsx`. If the sidebar lists it, add it to `VIEW_ORDER` in
`sidebarNavigation.ts`.

### Global State
| Layer | Tool | Holds |
|-------|------|-------|
| Page | React Router | which page, ids, tabs, sections |
| Server data | TanStack Query | properties, agents, listings |
| Client state | Zustand | `uiStore` |
| Search filters | the URL (nuqs) | Buy: `useSearchFilters`; Rent and Villas: `useListingsPage`. Open Buy with `openSearch(...)`, a saved search with `openSavedSearch(...)`, from `src/features/search`. Agency and agent pages keep their listings' search, filters, order, tab and page in the URL too (`ListingPortfolio` from `src/features/portfolio`); the agencies and agents directories their country and city (`src/features/directory-places`). See [Search](docs/architecture/search/README.md) |
| App state | `AppContext` (`useReducer`) | session and user, saved homes, comparison list, conversations, modals, alerts |

### Data Fetching
- Custom hooks in `src/features/*/hooks/` (e.g. `useProperty`, `useRealtimeProperties`)
- Direct `apiService.ts` calls for mutations
- WebSocket for real-time property updates

---

## Property Gallery — Dynamic Aspect Ratio

**Problem**: fixed-height containers cause dark letterbox bars or cropped images when the image aspect ratio doesn't match.

**Solution**: the container height is derived from each image's actual pixel dimensions.

```
ImageRatiosRef (useRef<Record<url, ratio>>)
    │
    ├── populated by: img onLoad → naturalWidth / naturalHeight
    ├── populated by: callback ref (handles already-cached images)
    └── read by: container style={{ aspectRatio: ratio ?? '16/9' }}
```

Key decisions:
- **Never reset ratio to null** when navigating — keeps previous ratio until new one loads (avoids flash to 16/9).
- **Cache by URL** — navigating back to a seen image applies ratio instantly.
- **`max-h: 90vh`** prevents portrait images from overflowing the viewport.
- `object-contain` ensures the full image is always visible; LQIP blurred background fills any bars.

---

## Home-Page City Gallery (Elastic Gallery)

Accordion of city panels rendered inside the hero, directly under its Buy /
Rent / List buttons: the active panel expands to 4× the width of its
siblings, the rest collapse into labelled slivers. Every panel offers Buy and
Rent actions, each opening `/search` or `/rent` filtered to that city.

```
CityShowcase (MongoDB)          ← the ONLY source of the gallery's content
  └── GET /api/city-showcase    ← active rows, display order (cached 5 min)
        └── getShowcaseCities() ← drops rows that fail validation
              └── useShowcaseCities()          (React Query, public key)
                    └── CityShowcaseSection    ← picks a random subset, maps to gallery items
                          └── <ElasticGallery> ← presentational, no data access
```

Key decisions:
- **No fallback list.** Nothing is hardcoded and no seeded photo library sits
  behind it, so `imageUrl` is required in the schema, on the wire and in the
  admin form. Empty or failed load → the section does not render.
- **Photo before row.** `POST /admin/city-showcase/upload-image` returns a URL
  the create form puts into its draft — a panel cannot be saved without one.
- **Expand vs. act are separate controls.** Hover, focus, or a tap expands a
  panel; only its Buy/Rent buttons navigate. Splitting these is what lets a
  touchscreen tap reveal a panel without committing to it — no "first tap
  expands, second tap selects" state to track.
- **Random per visit.** `pickShowcaseCities` draws `CITY_SHOWCASE_MAX_PANELS`
  (6) cities from every active one, one per country before any repeats, so the
  gallery reads as "the Balkans" rather than whichever handful was curated
  first. Memoised on the fetched list, so a re-render never reshuffles panels
  under the pointer.
- **Image quality.** Both automatic city-photo pipelines
  (`cityImageService.ts`'s Wikipedia fetch, `seedCityImages.ts`'s Commons
  fetch) and the gallery's own Cloudinary delivery request (`crop: 'limit'`)
  are written to never upscale a source smaller than the frame — upscaling,
  not the source photo, was what actually produced blurry panels.
- **Photo credit.** `imageCredit` (optional, e.g. "Photo by Jane Doe on
  Unsplash") shows as a small caption in the corner of an expanded panel,
  announced to screen readers rather than `aria-hidden` since it's real
  information, not a duplicate of the panel's own label. Admins sourcing
  photos from Unsplash/Pexels/etc. paste the credit line those sites already
  show next to their download button — most such licenses don't strictly
  require attribution, but carrying it costs nothing and is the safer default.

Admin: `AdminSidebar → City Gallery` (`/admin/city-showcase`),
`CityShowcaseManager` + `CityShowcaseForm` + `useCityShowcaseManager` +
`cityShowcaseImportService` (the "Import cities from database" action).

### City directory — typo-proofing the admin form

`CityShowcaseForm` always renders as a modal. Country is a closed `<select>`
sourced from the app's existing canonical `BALKAN_COUNTRIES` (never
free-text, so it can't drift from every other country filter in the app);
city is a free-text field paired with a `<datalist>` of names already known
for the chosen country, built from two sources: `CityMarketData` (via a
lightweight `GET /admin/cities`) and the gallery's own curated rows.

```
useCityShowcaseManager.save()
  └── ensureCityInDirectory({city, country, countryCode})
        └── POST /admin/cities  → upserts a minimal CityMarketData stub
              (all analytics fields zeroed, featured:false, dataSource:'manual')
              idempotent + case-insensitive, so it's safe to call on every save
  └── createCityShowcase / updateCityShowcase   (unchanged)
```

A city typed for a gallery panel is never lost to that panel alone: saving
always ensures it exists in `CityMarketData` too (as an inert stub — no
invented market statistics), so it becomes a selectable suggestion for every
other city picker and a candidate for the "Import cities from database"
action, without requiring a full market-data form.

### One photo per city — resolution across three collections

The same place can be curated three times over: as a city (`CityMarketData`,
Explore Cities), as a gallery panel (`CityShowcase`, the home page) and as a
villa destination (`VillaDestination`, the villas corridor). Each had its own
upload, so the same photo of Tirana was being sourced and stored three times,
and none of them was what Explore Cities actually drew.

`backend/src/services/cityPhotoService.ts` resolves them in one documented
order, keyed on a normalised (city, country) pair — `placeKey` is NFD,
accent-stripped, lowercased and punctuation-collapsed, so "Prishtinë",
"PRISHTINA " and "prishtina" are one place:

```
1. manual            — an admin set it on the city itself; always wins
2. city-gallery      — the active CityShowcase panel for this city
3. villa-destination — an active VillaDestination for the same place
4. auto              — whatever cityImageService's Wikipedia seeder stored
```

- **Batched, not per-city.** The Explore Cities list asks for ~90 cities at
  once, so resolution is exactly three queries (one per collection) regardless
  of how many cities are being resolved — `loadCityPhotoCandidates(pairs)`.
- **Each collection is independently fault-tolerant.** One lookup throwing is
  logged and skipped rather than failing the resolution: a gallery outage must
  degrade to the city's own photo, not blank every card on the page.
- **Villa destinations match on either name.** A destination names its place in
  `name`, and separately records which seeded city photo it borrowed
  (`imageCity`/`imageCountry`) — either identifies the city.
- **`https` only, everywhere.** A stored value that isn't an `http(s)` URL is
  dropped on both sides (`usableUrl` in the service, `validateCityPhoto` and
  `cityImageSources` on the client). These URLs land in an `<img src>` served
  to every visitor.

The resolved photo is attached by `withResolvedPhotos` in
`cityMarketDataService` (`getFeaturedCities`, `getCitiesByCountry`,
`getCityMarketData`), which returns `CityMarketDataResponse` — the wire type,
distinct from the stored row because `imageSource` widens from the stored
`'manual' | 'auto'` to the resolved four-value `CityPhotoSource`.

**The client reads it through `cityImageSources`**
(`src/features/cities/utils/cityImage.ts`), which returns an *ordered* list
rather than one URL:

```
[ city.imageUrl (resized if Cloudinary) , convention id `city-{country}-{city}` ]
   → then Wikipedia (card / hero only) → then a generated gradient
```

Both are returned because whether an image loads is only known in the browser:
the convention id 404s for any city without that asset, and a curated URL can
point at a photo since deleted. `CityMarketCard` walks the list by index in
state; `CityDashboard`'s hero and its "other cities" thumbnails walk it via
`dataset.sourceIndex` in `onError`. Before this the UI derived every city
picture from the convention id alone, which is why the stored `imageUrl` was
written by the backend and read by nobody — an admin edit changed a row and
nothing else.

**Admin:** `AdminSidebar → City Photos` (`/admin/city-photos`),
`CityPhotosManager` + `CityPhotoRow` + `useCityPhotosManager`.

- Shows what wins today with a badge naming its source, and offers the photos
  curated elsewhere for the same place as one-press **adopt** buttons.
- **Adopting copies the URL** and pins it as `manual` rather than pointing at
  the other collection. Deliberate: whoever curates villas can deactivate or
  replace a destination, and a city whose picture silently changed for that
  reason would be impossible to explain.
- Setting a photo marks it `imageSource: 'manual'`, which also makes
  `cityImageService.refreshCityImage` and `seedMissingCityImages` leave that
  city alone — an override the next automatic refresh would overwrite is not
  an override.
- **Clear override** unsets the fields and hands the city back to the chain;
  the Cloudinary asset is left in place, since another city or gallery panel
  may be using the same upload.
- Mutations invalidate `cityPhotoKeys`, `cityShowcaseKeys` and `['cities']`,
  and the routes call `invalidateCache('/api/cities')` — the photo is read by
  three surfaces, so an edit that only refreshed this screen would leave the
  public pages serving the previous picture until it went stale.

---

## Explore Cities — Market Update Digest

`/explore-cities` shows the *current* market figures. The digest answers the
question that page cannot: **what changed, and where did it change most?**

```
CityMarketData                         ← current figures (refresh job: 1st & 15th, 03:00)
  └── captureCityMarketSnapshots()     ← writes CityMarketSnapshot ONLY when the
        │                                 upstream fingerprint changed
        └── computeCityMarketChanges({ since })
              │   pairs each city's newest snapshot with its baseline at `since`
              │   → CityMarketChange (price delta, trend relabel, magnitude)
              └── runCityMarketDigest({ reason })
                    ├── cadence guard      (CityMarketDigestRun — newest attempt)
                    ├── window             (CityMarketDigestRun — newest `sent` run)
                    ├── recipients         (verified · emailPreferences.cityMarketUpdates)
                    ├── rankChangesForFocus(saved searches + home country)
                    └── emailService.sendCityMarketUpdateDigest()
```

Two triggers and two audiences:

| Reason | When | Gate | Audience |
|--------|------|------|----------|
| `source-update` | right after each market-data refresh | ≥ 7 days since the last **delivered** digest | everyone if a city moved ≥ `significantPriceChangePct` (5%); otherwise only the followers of the cities that moved |
| `monthly` | cron `0 9 2 * *` | ≥ 25 days since the last **delivered** whole-audience digest | everyone |
| `manual` | `POST /api/cities/market-digest/run` (admin) | none — but an empty digest is still never sent | everyone |

### Quarterly price history — kept for good

`CityMarketData` holds only today's price and snapshots expire after two
years, so each city's price is also **recorded by quarter and never deleted**.

```
updateAllCityMarketData()  (refresh job: 1st & 15th)
  └── recordCityPriceSample()          services/cityPriceQuarterService.ts
        ├── mergeSample · summarizeSamples   utils/cityPriceQuarters.ts (pure)
        └── CityPriceQuarter                 one row per city per quarter (UTC)
              avg · median · min · max · closing €/m², avg rental yield, readings
backfillCityPriceQuartersIfEmpty()     once, on a deployment with no rows yet:
                                       seeds past quarters from CityMarketSnapshot

GET /api/cities/history/:city/:country      getCityPriceHistory (cityHistoryService)
  └── mergeCityPriceHistory(estimated, recorded)   utils/mergeCityPriceHistory.ts
        recorded quarters win; older quarters are the BIS index or the synthetic
        curve, rescaled to meet the first recorded quarter → last 32 quarters

CityDashboard → price-history/PriceHistorySection
  └── PriceHistoryChart → Header · Plot (+ Tooltip) · Footer
        maths in src/features/cities/utils/priceHistoryChart.ts
```

Key decisions:
- **One reading per city per day** (the later wins): a manual refresh, a
  restart or a second backfill never over-weights a quarter.
- **Each reading keeps its basis**: `live` (official source fetched now),
  `research` (the stored research figure) or `unknown` (backfilled snapshot).
- **Recorded quarters are marked, not blended in silently.** Each point says
  `recorded`; the chart draws a dot for it (hollow while the quarter is still
  running) and the tooltip says "Recorded by BalkanEstate" or "Estimated".
- **"Official BIS" figures leave recorded quarters out**
  (`officialPriceSummary`), so our own readings are never labelled BIS.
- **No invented history, no invented numbers.** `city`/`country` must be place
  names (`getPlaceParam`, 400 otherwise); a city missing from `CityMarketData`
  is a 404, not a made-up curve. Points carry no transaction counts — we have
  none.
- **Checked where it enters the app.** `getCityPriceHistory` (frontend api)
  passes the response through `sanitizeCityPriceHistory`
  (`src/shared/utils/validation.ts`): bad quarters are dropped, the recorded
  count is recomputed, only an https source link is kept; a response that is
  not a price history becomes an error.
- **Never a dead end.** `PriceHistorySection` shimmers while loading; a failed
  request shows "Try again" (`role="alert"`), a 404 says the city has no
  history and links to the other cities. The route sits in a
  `QueryErrorBoundary`.

### Official price sources

Every "Source" link next to a city or country price comes from one registry,
`backend/src/config/officialPriceSources.ts` (`citedSourceUrl(country)`): the
FRED copy of the BIS series where the BIS publishes one, otherwise the
statistics office's own property/dwelling price page. The valuation page's
list (`src/features/valuation/data/officialMarketData.ts`) uses the same pages.

- **BIS covers six of our countries**: BG, GR, HR, MK, RO, RS. Albania,
  Bosnia and Herzegovina, Montenegro and Kosovo have no BIS series, so their
  sources never say "BIS". FRED IDs are the nominal series `Q{ISO2}N628BIS`.
- **Links are checked by opening them** (status, final address, page title;
  a real browser for sites that block scripts). A link that only reaches a
  homepage is replaced by the page that has the prices. Last checked
  2026-12-10: insse.ro (Romania) and stat.si (Slovenia) could not be reached
  from the check, the Bank of Greece blocks automated visits.
- `official-price-sources.test.ts` and `valuation-official-sources.test.ts`
  pin the registry; change them together with the links.

### Saved places — following a city

```
/explore-cities  ─ tab: All cities ─ CityMarketCard ─ SaveCityButton
                 └ tab: Saved places ─ SavedCitiesPanel
                        │
                        └── useSavedCities (React Query)
                              └── POST /api/saved-cities/toggle
                                    └── SavedCity { userId, cityKey }
                                          └── digest audience + ranking
```

Key decisions:
- **A follow is a subscription, not a bookmark.** `SavedCity` is what decides
  who gets an out-of-cycle email and which city leads it. That is why the panel
  states "we email you when the market in these cities moves" next to the list,
  with a link to the email settings.
- **The server decides what can be followed.** A save is rejected unless the
  city exists in `CityMarketData`, so the list is always joinable against real
  market data and stores the directory's spelling rather than the client's.
  `cityKey` ("tirana|albania") carries the unique index, so casing and
  whitespace can't produce duplicates and a concurrent double-save is resolved
  by the index rather than by a read-then-write race.
- **Following changes the audience, not just the order.** In a `saved-cities`
  run the email contains *only* the reader's followed cities; in an `all` run
  the followed cities lead and regional movers fill the remaining slots.
- **A follower-only send must not silence the monthly.** Cadence counts only
  *delivered* runs (a skipped run emailed nobody, so it cannot block the next
  one), and only an `all` run advances the comparison window — the rest of the
  audience is still owed those changes.
- **Per-reader watermark.** `User.cityMarketDigestSentAt` filters out changes a
  reader has already been emailed, so a follower who got an out-of-cycle alert
  does not see the same move again in the monthly roundup.
- **The saved tab reuses the market data the page already has.** The endpoint
  returns follow identities only; cards come from the loaded city list, so
  there is one source for every market number. A followed city with no market
  row still gets a row (with an unfollow control) rather than vanishing.

Key decisions:
- **A snapshot means "the sources published something".** The fingerprint hashes
  only upstream figures (price, growth, yield, scores, trend) and deliberately
  excludes platform-derived counts (`listingsCount`, `averageDaysOnMarket`),
  which change on every listing edit. Without that exclusion every capture would
  look like fresh source data and the email would fire on our own noise.
- **Two triggers, not two pipelines.** "Every month" and "whenever the sources
  update" are the same job with different gates, so there is one place where the
  audience, the ranking and the copy are decided.
- **The run collection owns cadence *and* the window.** The newest run of any
  status says how recently we tried (that is what prevents a double send); the
  newest `sent` run's `windowEnd` is where the next diff starts (that is what
  prevents reporting the same move twice). A skipped or dry run advances neither,
  so changes accumulated in its window are still owed to the reader.
- **No fabricated percentages.** A delta is `null` — never a number — when the
  baseline is zero, a reading is missing/non-finite, or the change exceeds
  `maxCredibleChangePct` (corrupt feed, not a market that doubled overnight). A
  city with no baseline snapshot is skipped rather than reported as a jump from
  nothing, and a city whose figures are incomplete never enters a snapshot.
- **A re-labelled market is news at any size.** A sub-threshold price move is
  still reported when `marketTrend` flipped — "Belgrade is now declining" is
  exactly what a percentage cannot convey.
- **Personalised order, shared content.** Every reader gets the region's biggest
  movers; cities from their saved searches sort first (and carry a ★), their
  country next. Ranking is a pure function (`rankChangesForFocus`) over a focus
  set, so it is testable without users.
- **Charts drawn with table cells.** Bar widths are `<td width="N%">` — the only
  chart primitive every mail client renders identically. No images to block, no
  CSS gradients to strip.
- **Its own unsubscribe.** `emailPreferences.cityMarketUpdates` is switchable on
  its own: the footer's first link carries `type=cityMarketUpdates`, so turning
  the digest off leaves property alerts, price drops and messages untouched.
  Transactional mail is never switched off, by any link.
- **Thresholds are config, not literals.** `config/cityMarketDigest.ts` reads
  env overrides through a validator — a malformed value falls back to the
  documented default instead of poisoning the job, and `significant` is clamped
  so it can never be looser than `material`.

Files — backend: `services/cityMarketChangeService.ts` (capture + diff),
`services/cityMarketDigestService.ts` (audience + orchestration),
`services/savedCityService.ts` (follows), `jobs/cityMarketDigestJob.ts`
(cron/admin entry points), `models/CityMarketSnapshot.ts`,
`models/CityMarketDigestRun.ts`, `models/SavedCity.ts`,
`config/cityMarketDigest.ts`, `emailService.sendCityMarketUpdateDigest`.
Frontend: `features/cities/components/{CityMarketCard,ExploreCitiesTabs,
SavedCitiesPanel,SaveCityButton}.tsx`, `hooks/useSavedCities.ts`,
`api/savedCitiesApi.ts`.

Endpoints: `GET/POST /api/saved-cities` (follow list and toggle, per reader);
admin `GET /api/cities/market-digest/preview` inspects the pending changes and
`POST /api/cities/market-digest/run` (`{ dryRun?, force? }`) sends on demand.

---

## Neighbourhood Map — shapes, basemap, freshness

The Explore-Neighborhoods map draws one partition of the city and says which
kind it is drawing:

```
GET /api/cities/geodata/:city/:country
  └── geoDataService.getCityGeoData()
        ├── Nominatim  → city area id
        ├── Overpass   → admin relations (level 7–10)
        │                + place areas (neighbourhood/suburb/quarter/…),
        │                  as relations AND closed ways
        ├── selectBoundarySet()   ← ONE coherent set, never a mix
        │     admin at 3–60 features  → source: 'admin'
        │     else ≥3 place areas     → source: 'place'
        └── cached 90 days with its fetch time

CitySuburbMap
  ├── real boundaries → GeoJSON from OSM            ("📍 OSM boundaries")
  └── none available  → tessellateDistricts(centres) ("◇ Approx. districts")
```

Key decisions:
- **Neighbourhoods are usually not administrative units.** Tirana's Blloku is
  `place=neighbourhood` on a closed way, so a query restricted to
  `boundary=administrative` relations returned nothing and every such city fell
  back to drawn circles. The query now also asks for place areas, and ways as
  well as relations, because that is how neighbourhoods are actually mapped.
- **One partition, never two.** Administrative districts and place areas cover
  the same ground; drawing both would overlay two different truths.
  `selectBoundarySet` picks admin when it exists at a readable granularity
  (coarser level first: level 9 districts beat level 10 blocks), else places.
- **An unnamed area is dropped.** Every polygon carries a permanent name label,
  so a shape with no `name` tag was previously labelled "Region 123456".
- **Circles → a nearest-centre partition.** Where OSM has no polygon, the
  fallback is a Voronoi tessellation of the neighbourhood centres
  (`utils/districtTessellation.ts`): contiguous, non-overlapping districts that
  read as a map, instead of overlapping bubbles that hid each other and their
  labels. It is an approximation of *where a neighbourhood is nearest*, not a
  claim about borders, and the badge says so. Pure and dependency-free
  (half-plane clipping), with the invariants tested: every centre falls inside
  its own district and inside no one else's.
- **Basemap keys are resolved centrally.** CARTO and Stadia now watermark
  keyless tiles with "API KEY REQUIRED" — which is what covered the map.
  `config/mapStyles.ts` substitutes a keyless provider unless a key is set:
  - `VITE_CARTO_API_KEY` / `VITE_STADIA_API_KEY` → use those providers, key appended
  - no key → OpenStreetMap (`VITE_MAP_KEYLESS_PROVIDER=esri` switches every map
    to Esri's light/dark grey canvas, which is closer to the CARTO look)

  The var is supplied to the production build in `.github/workflows/deploy.yml`
  (overridable by a repo secret), to CI, and to the dev compose file, and is
  documented in `.env.example`. OSM's Tile Usage Policy asks heavy/commercial
  users to move to their own or a commercial provider — setting a CARTO key is
  that exit, with no code change.
  Attribution travels with the resolved layer, so a substituted basemap is
  never credited to CARTO. Every tile host must also be in the backend CSP
  (`imgSrc` in `middleware/security/securityHeaders.ts`) — a missing host fails as blank tiles.
- **Estimated prices are stacked, not justified.** In a ~140px tile a
  right-aligned price collided with the wrapped label ("1-Bedroom€174,000").
  The tiles now read label → price → size, with `tabular-nums` so the four
  figures align across the grid. `utils/priceEstimates.ts` does the arithmetic
  behind the shared `validatePrice`/`validateArea` guards: an unusable €/m²
  (zero, missing, non-finite, absurd) yields *no* estimates and the section
  hides, rather than rendering a grid of confident "€0"; one bad size drops its
  own tile, not the grid.
- **The reader is told when the data was fetched.** `DataFreshness` renders the
  age ("Data fetched 3 days ago") with the exact timestamp in the tooltip and a
  screen-reader `<time>`; it renders *nothing* without a usable timestamp rather
  than implying freshness. Shown for the suburb figures and, separately, for the
  OSM shapes on the city dashboard, and for the newest row in the set on
  `/explore-cities`. A future timestamp (clock skew) reads as "just now".

---

## Property Map — "Full Map" Destination

The cinematic property map ends in a **Full Map** button. Which full map that
is depends on the listing, not on the button:

```
src/shared/map/mapDestination.ts
  ├── resolveMapDestination({ propertyType, listingType })
  │     luxury-villa → /villas   (gold accent,    "Villas Map")
  │     rent         → /rent     (blue accent,    "Rentals Map")
  │     sale         → /search   (emerald accent, "For-Sale Map")
  │     unknown      → /search   (neutral,        "Full Map")
  └── buildMapFocusTarget(property) → validated { lat, lng, address } | null
        │
        ├── PropertyMapLink  → Map3DBuildings → Map3DControls  (label + colour)
        └── PropertyDetailsPage.handleNavigateToMap            (navigation)
```

Key decisions:
- **One record drives both label and navigation.** The button's text, its
  accent colour and the route it opens all come from the same frozen
  `MAP_DESTINATIONS` entry, so a button can never promise one map and open
  another.
- **Luxury villas win over the listing type.** They are a curated market
  carrying both rentals and sales (`useVillaSearch`), so a villa *for sale*
  still belongs on the villas map — sending it to `/search` dropped the
  visitor into a list that no longer contained the property they came from.
- **Routed, not dispatched.** `handleNavigateToMap` calls
  `navigate(destination.path)` instead of dispatching `SET_ACTIVE_VIEW`, so
  the address bar and the back button follow the visitor onto the map. The
  route handler clears the selected property itself.
- **Untrusted input.** `propertyType` / `listingType` are normalised (not
  trusted to be domain literals) and an unrecognised market falls back to the
  neutral buy map. `buildMapFocusTarget` runs `validateCoordinates` and
  returns `null` rather than a partial payload, so a listing with a missing or
  out-of-range coordinate navigates *without* a fly-to instead of flying the
  destination map to (0, 0). The address is sanitised and length-capped before
  it enters map state.

### One villa mark everywhere

`LuxuryVillaIcon` (`constants/icons.ts`) is a villa under a crown — the same
figure the map pins carry (`src/shared/map/villaMarker.ts`). It is used by the
sidebar's Luxury Villas tab and by `PropertyInfo`'s property-type card, which
previously fell through to the generic `CubeTransparentIcon` because
`luxury-villa` was missing from its icon list. The card's type name reads from
`map.propertyTypes` — the app's one translated list of type names — instead of
a card-only key set that had no entries and rendered the raw `Luxury-Villa`
slug.

---

## Search — nothing in the area

```
buy · rent · villas ──┐
listInView ──────────┤  (src/features/search/presentation/listInView.ts)
                     ├── in drawn area / map view → those listings, outOfArea: null
                     └── none in view → outOfAreaFallback(list, mapCentre)   src/features/search/outOfArea.ts
                           ├── validateActivePromotion(p)   isPromoted + live end date (validation.ts)
                           ├── premium            → always, any distance
                           ├── highlight/featured → only within OUT_OF_AREA_RADIUS_KM (150 / 75 km,
                           │                        haversineDistanceKm from @/shared/geo)
                           │     ranked tier → urgent → nearest            kind: 'promoted'
                           └── no promotion qualifies → nearest town's listings   kind: 'nearest'
Page → OutOfAreaBanner (src/components/search, role="status") above the list
```

- **Say it, then offer something.** A view with no listings used to fall back to
  every nearest listing, so a Durrës flat read as a result for "Budva". Now the
  banner says the area is empty and names what follows.
- **Importance decides who travels.** Premium (the most expensive tier) is shown
  from anywhere; cheaper tiers only when they are close enough to be relevant.
- **Never nothing.** If no promotion qualifies, the nearest town's listings are
  shown (with a Reset Filters link). The list is empty only when no listing
  matches the filters at all — then each page's own no-results state shows.
- **Bad data never throws.** Expired or unparsable promotion dates are not
  promotions; listings without usable coordinates rank last; an invalid map
  centre keeps premium and drops the radius tiers.
- One rule, three pages: change it in `outOfArea.ts`, not in a page.

---

## Map Clusters — opening a bubble

A cluster bubble is a promise: "there are N listings here". Tapping it has to
keep that promise, so the interaction is driven by the cluster's *own* markers
rather than a fixed zoom step.

```
MarkerClusterer.onClusterClick
  └── createClusterActivation()            src/features/map/utils/clusterZoom.ts
        ├── bubble press + ripple          (skipped under prefers-reduced-motion)
        ├── boundsOfPositions(members)  ─┐
        ├── cameraForBounds(...)         ├─ src/features/map/utils/clusterCamera.ts
        ├── createFlightPath(from, to)  ─┘  (Van Wijk & Nuij optimal path)
        │     └── rAF → map.moveCamera(...) each frame
        └── on map idle
              ├── bloomMarkers()   — revealed pins pop in, nearest anchor first
              └── spiderfy()       — only when no zoom could separate them
```

Key decisions:
- **Fit the cluster, don't guess a zoom.** The old handler panned to the click
  point and stepped `+4` zoom levels on a `setInterval`, which overshot small
  clusters and left big ones still clustered. The camera now targets
  `cameraForBounds` of the member markers, so the listings the bubble stood for
  are on screen when it lands. When those bounds already fill the viewport the
  target is nudged to `currentZoom + 1`, so a tap always visibly breaks the
  cluster up instead of looking inert.
- **One movement, not three.** `createFlightPath` is the Van Wijk & Nuij (2003)
  smooth-and-efficient zoom interpolation — the curve behind Mapbox's `flyTo`.
  It arcs the camera out mid-journey and eases it down onto the target in a
  single rAF-driven move, instead of pan → wait → step the zoom.
- **Fractional zoom only where it renders.** Vector maps get the continuous
  path; raster maps quantise each frame and aim at an integer zoom from the
  start, so the final frame never snaps sideways.
- **The visitor can always take over.** A drag or wheel during the flight
  cancels it where it stands (and cancels the reveal with it).
- **Spiderfy is the safety net, not the mechanism.** `cameraForBounds` reports
  the zoom the bounds *actually* need; only when that exceeds the map's own
  `MAP_MAX_ZOOM` — i.e. no zoom level could ever separate the pins — do the
  members fan out on leader lines. Collapse restores every original position
  and hands visibility back to the clusterer, so its model is never left
  mutated. A property refresh mid-flight `collapse()`s a spider but must not
  `reset()` the camera.
- **The maths is separate from the map.** `clusterCamera.ts` is pure geometry
  over Google's 256px Web Mercator world with no Google or DOM dependency,
  covered by `src/tests/clusterCamera.test.ts`; `clusterZoom.ts` is the
  Google Maps and DOM half.
- **The bubble is a control.** It carries `role="button"`, a tab stop, an
  `aria-label` from `search:map.cluster.zoomIn` (pluralised per locale), and
  Enter/Space activation — previously it was a bare `div` with a click handler,
  invisible to keyboard and assistive tech.

---

## Map Terrain Tool — slope and where to build

"Terrain" on the search map (next to Measure): tap corners 1, 2, 3… around a
piece of land, press **Show slope**, and the area is painted as a smooth
surface coloured by steepness (green → red) with white contour lines, range
labels ("3–5%"), slim arrows pointing downhill, a frosted-glass panel with the
headline numbers and the split across five slope classes, and a house drawn
at the best place to build. **View in 3D** opens the plot in 3D with the
land round it — real relief and the satellite photo for a few times the
plot's size — the buildings round it at their heights, and a house, to
turn, tilt and fly around.

```
GoogleMapComponent
  ├── useTerrainTool(map, showTerrain)        src/features/map/terrain/hooks
  │     ├── useMapPointDrawing — map taps → corners (crosshair, no dbl-tap zoom)
  │     ├── validateTerrainArea — ≥3 corners, edges don't cross, 100 m² – 7.5 km
  │     ├── useElevationGrid(requestBounds(area))   TanStack Query, terrainKeys
  │     │     └── GET /api/terrain/elevation-grid?south&west&north&east
  │     └── analyzeTerrain(grid, area)        pure, utils/
  │           ├── computeSlopeField   Horn's method, slope % + fall line per cell
  │           ├── computeTerrainStats 5 classes: flat <3, gentle <8, moderate <15, steep <25, very steep
  │           ├── findBuildSpot       largest easy patch (<8 %), its deepest cell
  │           ├── slopeArrows / slopeLabels   both keep clear of the house
  │           └── contourInterval     1–100 m, a dozen lines at most
  ├── TerrainMapLayers   outline, corners, arrows, labels, house roof, pin
  │     └── useSlopeGroundOverlay — slopeImageUrl → GroundOverlay (fades in)
  └── TerrainPanel       draw step / loading / failed / results (glass, lucide icons)
        └── Terrain3DButton → Terrain3DDialog (lazy)
              ├── PlotModelScene   three.js canvas, "Best spot" label, loading / no-WebGL states
              │     ├── useSurroundings — heights round the plot (surroundingsBounds) and
              │     │     useNearbyBuildings — OpenStreetMap buildings (buildingsArea, fetchBuildings)
              │     ├── useSurfacePictures — satellite photo (TanStack), grey relief, plot layers
              │     └── usePlotModel — renderer, OrbitControls, stretch, haze; useCameraButtons
              │           └── createPlotScene  ground surface, the plot's sheet (drapeMesh),
              │                                buildingsLayer, houseModel3d, lights, fog
              ├── Scene3DControls  Slope / Satellite, height 1–5×, Camera3DControls
              └── Terrain3DInfo    size, height range, colour scale, stretch note
```

**The slope picture** (`slopePixels`, painted once per analysis and cached in
`slopeImageUrl`): the ~8 m grid is softened (the ~30 m survey leaves a grid
pattern), resampled with Catmull-Rom splines to up to 1024 px, coloured from
one continuous scale (`slopeRamp` — the legend, labels and 3D view use it
too), lit softly from the north-west (`hillshade`), and crossed by antialiased
contour lines, every fifth stronger. The canvas then keeps only what lies in
the drawn shape.

**The house** (`house.ts`): a 12 × 9 m one-storey house, true size, long side
across the fall line (east–west on level ground). In 2D it is a roof seen from
above, one slope lit and one shaded. In 3D it is a three.js model
(`houseModel3d`) — walls on a footing, gable roof, windows, a door facing
downhill — that casts a real shadow on the land.

Key decisions:
- **Heights come from Terrain Tiles** (AWS Open Data, Terrarium PNGs, free, no
  key). The backend (`backend/src/services/terrain/`) reads them, decodes with
  sharp, caches 64 in memory, and returns a height grid (8 m at the finest, at
  most 10 000 cells, boxes up to 8 km a side). Rate limited per IP. The 3D model
  is built from that same grid. `TERRAIN_TILES_URL`
  overrides the source.
- **Server samples, client analyses.** The endpoint is a plain height grid; all
  the judgement is pure, unit-tested code in the client.
- **Markers above the slope picture.** A Google GroundOverlay shares the
  overlay layer with OverlayViews and is added later, so it would cover them:
  corners, arrows and labels live in the overlay-mouse-target pane, the pin in
  the float pane.
- **The plot in its surroundings.** Map-based 3D (MapLibre relief, then
  Google photorealistic 3D) looked flat at plot scale, so the 3D window draws
  its own scene with three.js. A second height grid covers a square four
  plot widths across (1.2–7 km, `surroundingsBounds`); if it can't be had the
  view falls back to the plot's own grid. Over that ground goes the satellite
  photo (Esri tiles stitched at zoom ≤ 17 — past that Esri answers "Map data
  not yet available"), or the relief in soft grey until it arrives; its edges
  fade into a haze that the fog and the sky share (`HAZE`), so there is no
  hard end to the land. The plot has its own sheet just above the ground
  (`drapeMesh`, drawn with a polygon offset), carrying its slope colours and
  outline at full sharpness — in one picture with kilometres of land a small
  plot was a blur. "Satellite" leaves only the outline on that sheet.
- **Buildings come from OpenFreeMap's vector tiles**, the source the 3D
  location map uses: zoom-14 tiles over a square three plot widths across
  (0.6–1.6 km, `buildingsArea`), decoded with `@mapbox/vector-tile`. Each
  outline is clipped to its own tile so buildings split across tiles meet
  without doubling, and stands on the lowest ground under it with its roof
  `render_height` above the highest (5 m when the map has none — the info
  card says so). Buildings keep true height when the ground is stretched.
  One merged mesh, flat-shaded, pale like an architect's model. If the tiles
  can't be read the view simply has no buildings and no "Buildings" switch.
- **Heights can be stretched 1, 2, 3 or 5×**, opening at what the relief
  needs (`defaultExaggeration`); changes animate the mesh's vertical scale.
- **The camera opens framing the plot with room round it** (`fitRadius`: the
  plot's half-diagonal against the narrower field of view, so an upright
  phone stands further back), looking uphill (`openingBearing`), and, on wide
  screens, lifted clear of the controls with a view offset. OrbitControls with
  damping move it by hand; the buttons tween along the orbit the short way
  round (`orbitCamera`).
- **3D is optional.** three.js loads only when the view is opened; without
  WebGL the dialog says so and leads back. Under reduced motion moves are
  instant and there is no fly-around.
- **Honest about precision.** ~30 m survey: the panel says "estimate, not a
  topographic survey"; the 3D card says how much heights are stretched.

## 3D Property Map — Sun & Shadows

The 3D building view on a listing (`Map3DBuildings`, MapLibre) simulates where
the sun is and which surfaces it reaches, ShadeMap-style: buildings cast shadows
onto the street **and onto each other's walls and roofs**, for any date and time.

```
use3DMap
  ├── guessBalkanTimeZone(lat, lng)        src/features/map/utils/solarPosition.ts
  ├── getLocalSunTimes(date, …)  → useShadowTimelapse(…, sunInfoOverride)
  ├── getSunPosition(zonedDateAtHour(date, sliderHour, tz), lat, lng)
  │     ├── BuildingShadowLayer.setSun(azimuth, altitude)
  │     └── map.setLight(...)             — sunlit faces brighten
  └── on moveend / building tiles loaded
        └── collectBuildingCasters(map, source, 'building', center, radius)
              └── BuildingShadowLayer.setCasters(...)
                    src/features/map/components/BuildingShadowLayer.ts
```

Key decisions:
- **Real shadow mapping, not flat polygons.** The old version pushed each
  footprint along the sun direction and painted it flat under the buildings, so
  a shadow could never climb a neighbour's facade. `BuildingShadowLayer` is a
  MapLibre custom WebGL layer: `prerender` draws the buildings into a depth map
  seen from the sun (orthographic), and `render` redraws ground, walls and roofs
  with the map camera, darkening every fragment the sun cannot see (4×4 PCF for
  soft edges). Walls facing away from the sun are shaded too.
- **Acne-free by construction.** Only faces turned away from the sun go into
  the depth map, so a sunlit surface never compares against its own depth.
- **Tile artefacts are handled explicitly.** Vector tiles split buildings at
  tile edges and repeat them in the buffer of neighbouring tiles. Walls with
  another solid directly outside them are skipped (no seams through facades),
  and each pixel is shaded once using MapLibre's own 3D stencil IDs (no
  doubled darkness where copies overlap).
- **The slider is the property's wall clock.** Listings carry no time zone, so
  `guessBalkanTimeZone` places the point in CET or EET from border polylines;
  sunrise, sunset and solar noon are solved from the same ephemeris the shadows
  use, so "Sunset" on the slider is where the shadows actually vanish.
- **No native inputs over the map.** The time scrubber and date stepper
  (`SunTimeScrubber.tsx`) are drawn by us rather than `<input type="range">` /
  `<input type="date">`: newer Safari renders those with "liquid glass"
  overlays (a magnifying thumb while dragging, a picker popover) that float
  over the map and hide the very shadows being inspected.
- **Never fail silently.** Production strips `console`, so the layer reports a
  `ShadowLayerStatus` (ready / failed with a reason / building count) that the
  panel turns into a one-line notice. GL objects are created lazily in
  `prerender`, never in `onAdd`: MapLibre caches which texture and
  renderbuffer are bound and only resynchronises after prerender/render.
  The shadow target steps down 4096² → 2048² → 1024² if a GPU refuses a size.
- **The sun rides a straight line, on the side it really is.** `SunIndicator`
  sits on a horizontal line across the sky at `0.5 + 0.5·sin(azimuth − bearing)`:
  the sun's sideways direction as seen from the camera, so a sun east of the
  view is on the right, and it is always on the opposite side from where the
  shadows fall (tested for every bearing in `src/tests/sun-indicator.test.ts`).
  It glides as time passes or the map turns, never jumping edge to edge; the
  🌅/🌇 markers sit at that day's sunrise/sunset directions. Colour follows the
  solar altitude (orange near the horizon); it moves by CSS transform.
- **Phones and tablets get their own layout.** Below `lg` the Sun & Shadows
  controls open as a compact bar docked to the bottom of the map (time, play,
  speed, close / scrubber / date + sun direction) instead of stacking in the
  right-hand button column, where it overflowed a 420–520px map and squashed
  the buttons. Opening it tucks the floor panel into its "Floors" button and
  hides Fly/Full Map while open. The sun's track and size are per breakpoint
  so it always sits between the title card and the compass.
- **Smooth playback.** `useShadowTimelapse` starts one rAF loop per play and
  advances by real elapsed time, reading speed/range through a ref — the old
  loop was re-created on every render, which reset its clock and made time
  jump unevenly. The 3D map plays one simulated hour per second at 1x. A
  former effect that eased the camera bearing and restyled every building on
  each frame is gone; the map no longer turns by itself during playback.
- **Cheaper while moving.** When the sun changes again within 250 ms
  (playback, scrubbing) the shadow map is drawn at half resolution into a
  corner of the same texture with a 2×2 filter, and redrawn at full
  resolution with 4×4 filtering once the sun settles.
- **The page's section rail steps aside.** `PropertySectionNav`'s floating
  "On this page" rail fades out while the 3D map fills the viewport, so it
  never sits over the map's controls or the shadows being inspected.
- **Bounded cost.** Shadows cover a zoom-dependent disc (400–1100 m) that
  fades at its edge; the depth map is 4096² on desktop and 2048² on small
  screens, and is only re-rendered when the sun or the buildings change.
- **The maths is separate from the map.** `solarPosition.ts` has no MapLibre or
  DOM dependency and is covered by `src/tests/solar-position.test.ts`
  (published Belgrade sun times, DST, 32 towns' time zones).

---

## Floor Plan — Floors & Photo Spots (Zillow-style)

A listing can have **several floor plans** (Floor 1, Floor 2, Attic,
Basement…), and each photo can record **where on which floor it was taken and
which way the camera faced**. Buyers browse the plans and the photos together.

```
Property.floorplans?: { url, publicId?, label? }[]   (max 10, in order)
Property.floorplanUrl   — mirrors floorplans[0] (pre-validate hook) for older readers
PropertyImage.floorplanSpot?: { x, y, angle, floor? }
   x, y   — % of that floor's plan image (0–100, origin top-left)
   angle  — degrees clockwise from "up" on the plan (0–359)
   floor  — index into floorplans; absent = first floor

Read floors with getFloorPlans(property) and a spot's floor with spotFloor(spot)
(src/shared/utils/floorplans.ts): listings saved before floors existed only have
floorplanUrl and spots without `floor`, and still work.

Seller: ListingImageUpload (floor cards: name / replace / remove)
          → FloorPlanPhotoPlacer (floor chips; spots via setPhotoSpots)
Buyer:  PropertyGallery mini-plan ⇄ FloorPlanViewerModal
          ├── Photos tab     — big photo, sidebar with one FloorPlanMiniMap per floor
          └── Floor Plan tab — pan/zoom plan over a blurred photo, floor cards,
                               green squares that jump to their photo
```

- **Storage** — the spot lives on the image itself (`images[].floorplanSpot`,
  a validated sub-schema in `backend/src/models/Property.ts`), so it travels
  with the photo through reorder, delete and edit round-trips. On create,
  `organizeListingMedia` returns images 1:1 in order, and spots are carried
  across by index.
- **Validation** — `validateFloorplanSpot` / `sanitizeFloorplanSpot` and the
  `MAX_FLOORPLANS` / `MAX_FLOORPLAN_LABEL` limits in
  `src/shared/utils/validation.ts`; spots read back for editing are sanitised.
- **Floors change → spots follow** (`useListingForm`): replacing a floor's plan
  drops the spots on that floor; removing a floor drops its spots and moves
  spots on later floors down one.
- **Markers** — buyers see Zillow's green squares, with the photo on screen as a
  red square plus a yellow view cone (`PhotoSpotSquare`); the seller's editor
  uses numbered cameras with an aim handle (`PhotoSpotMarker`). Both live in
  `src/components/property/PhotoSpotMarker.tsx`.
- **Sync** — the viewer opens on the photo showing in the gallery (Photos tab)
  or on the plan (Floor Plan tab, from the details section). The stage floor
  follows the photo on screen; tapping a square jumps to its photo; the plan
  pans to the current square only when it is off screen; the gallery follows
  via `onPhotoChange`. Room labels (saved on the device) are per floor.
- **Full-screen overlays are portalled to `<body>`** and sized `100dvh` with
  safe-area padding. Opened from the listing form, an ancestor's
  `backdrop-filter`/`transform` otherwise becomes the containing block for
  `position: fixed`, stretching the overlay to the form's height (scrolling).
  Nothing in them scrolls except a list that genuinely overflows (3+ floors).
- **Pan/zoom** in `FloorPlanViewerModal` keeps the view in a ref and writes the
  transform to the DOM once per animation frame; React state only follows the
  settled zoom. The plan is laid out at its fitted size and CSS-scaled from
  there, the view is clamped so the plan can never leave the frame, and a
  `ResizeObserver` refits it when the stage changes size. The plan stays
  mounted under the Photos tab so it keeps its zoom and listeners.
- The placer sizes the plan to its stage with a `ResizeObserver`; the mini plans
  fit their cards with container query units (`cqw`/`cqh`).
- **Photo switching** (Photos tab) uses framer-motion: the photo slides in from
  the side it comes from (direction kept in `photoDir`), crossfading with a
  blurred copy behind it, and follows a finger swipe (`drag="x"`, a fifth of the
  width or a fling changes photo). Reduced-motion users get a plain fade.
  Neighbouring photos are preloaded. The photo is centred with flexbox and
  `max-w-full max-h-full` — an absolutely positioned `h-full` image was drawn at
  its natural height, top-aligned, on iOS Safari.
- **Mini plans pan and zoom freely** (`FloorPlanMiniMap`): drag with a finger or
  mouse, pinch / trackpad-pinch about the fingers, double-tap to toggle a
  close-up, or the slider. Same pattern as the big viewer — the view
  `{ z, x, y }` lives in a ref, is clamped to the card, and is written to the DOM
  once per frame; squares counter-scale via `--mini-inv`. A press only becomes a
  drag after 5 px (pointer capture starts then), so a tap still reaches its
  square, and the click ending a drag is swallowed. When zoomed, a new photo
  glides its square into view. The slider is drawn (`role="slider"`, arrow /
  Home / End keys) rather than an `<input type="range">`, which iOS Safari
  paints as a tall pill whatever its styled height.

---

## Under Construction — a promise, not a fact

A listing that is still going up carries a *promise* ("finished in 2028") where
a finished one carries a *fact* ("built in 2019"). Rendering the first in the
"Year Built" cell states a completion nobody can stand behind, so the two are
kept apart end to end.

```
src/shared/property/construction.ts          ← read side (pure, no imports)
  ├── normalizeConstructionStatus(value)     unknown → 'ready'
  ├── resolveConstruction(record)            → { status: 'ready' }
  │                                          | { status: 'under-construction',
  │                                              expectedYear: number | null }
  └── buildConstructionFields(input)         → the persisted trio
        │
        ├── validation.ts   validateCompletionYear · validateConstruction  (write side)
        ├── ListingFormHelpers.validateListing   ← form-submit boundary
        ├── apiService / propertyApi transformers ← API ingestion boundary
        ├── PropertyCard badge · PropertyInfo details row
        └── backend/src/utils/constructionStatus.ts (mirror) → Property pre('validate')
```

Key decisions:
- **Two fields, one meaning, checked together.** `constructionStatus` and
  `expectedCompletionYear` are each individually valid whatever the other says;
  only the *pair* can be wrong. `validateConstruction` is therefore the unit
  both boundaries call.
- **The year is optional, and it is the seller's to choose.** "Under
  construction, handover not announced" is an ordinary listing, and a date
  that is years out — or one that has already slipped — is the seller's own
  estimate to stand behind. So the guard asks only *is this a year at all*
  (a whole number in `MIN_COMPLETION_YEAR` .. `currentYear +
  COMPLETION_YEAR_HORIZON`, deliberately wide). Anything narrower overrules
  someone who knows their project better than we do; the one thing rejected is
  a value that would render as a badge with unreadable text on it.
- **Unknown reads as ready.** Every listing written before this feature has
  neither field, and that is exactly what they are. `normalizeConstructionStatus`
  gives the same answer for a legacy row, a typo and a hostile payload, so no
  caller has to special-case the absent case.
- **No year means no year shown.** `resolveConstruction` returns
  `expectedYear: null` — never a partial or guessed value — when none was given
  or the stored value is not a usable year. The badge and the details row then
  say "Under construction" without a date, instead of printing whatever the
  field happened to hold. Same rule as `DataFreshness`: render nothing rather
  than imply something untrue.
- **`yearBuilt` mirrors the completion year.** It is schema-required and it is
  what every year sort and year filter reads; left at "this year" a 2029
  handover would file under 2026. The mirrored value is never *displayed* as a
  year built, because the UI asks `resolveConstruction` first. With no year
  given, `yearBuilt` keeps what the seller entered.
- **A missing year never downgrades the status.** `buildConstructionFields`
  and the server hook both keep `under-construction` when the date is absent
  or unusable. Falling back to 'ready' there would quietly republish an
  unfinished building as a finished one — the opposite of what the flag is
  for.
- **The server is the last word.** `backend/src/utils/constructionStatus.ts` is
  a deliberate mirror rather than a shared import (the backend compiles from
  its own `rootDir`, and the importer and other API clients never run the
  client's copy). `Property.pre('validate')` applies it on every write path —
  create, update, import, admin edit — so the rule cannot be skipped by
  reaching a different controller. It coerces what it safely can and rejects
  only a completion year that is not a year.
- **A rejected pair is a 400, not a 500.** `respondIfValidationError`
  (`middleware/propertyValidation.ts`) turns a Mongoose `ValidationError` into
  the same `{ field, message }[]` shape `handleValidationErrors` produces.
  Before it, a schema rejection fell through the controller's catch-all and
  came back as "Error updating property" with nothing naming the bad field.

---

## Total Area — one size, asked for once

Every listing states one size, `sqft`, and everything compares listings by it:
the stat on the card, the price-per-m² line, the `minSqft`/`maxSqft` filter and
the area sorts. But most types are *described* by a breakdown instead — a flat
by gross and net, a house or villa by its plot and its footprint, business
premises by their open-plan floor — and those are separate fields. A seller who
filled the breakdown and left the plain total-area box blank stored `sqft: 0`,
which printed as "0 m²" beside a description reading "79 m² gross".

```
src/shared/property/area.ts                  ← the rule (pure)
  ├── typeHasMeasuredBreakdown(type)         does this type describe its own size?
  ├── resolveDisplayArea(record)             widest stated figure, as { value, source }
  └── resolveTotalArea(record)               ↑ as a plain number
        │
        ├── ListingFormFields          hides the plain box where a breakdown is asked for
        ├── useListingForm             preview + submit
        ├── apiService / propertyApi transformers ← API ingestion boundary
        ├── PropertyInfo · PropertyCard · HighlightedPropertyCard · glass-cards
        ├── map popups · MapPropertyMarker     (raw rows: cannot trust `sqft`)
        ├── backend/src/config/propertyArea.ts (mirror) → Property pre('validate')
        └── scripts/backfillPropertyAreas.ts   one-off, to make the stored field agree
```

Key decisions:
- **Asked once, not three times.** The form asks a type for its own breakdown
  *or* for a plain "Area", never both — `typeHasMeasuredBreakdown` decides, and
  the same function decides which the write path believes. A villa once showed
  Land, Building and Area together with nothing saying which one sized it.
- **The total is the widest figure the seller stated, not a field chosen in
  advance.** There is no per-type priority table: the resolver takes the
  largest value across the area fields the type table says this type carries.
  A flat quoted 98 gross / 77 net is 98; a villa on a 1500 m² plot with a
  500 m² house is 1500. A table of priorities gave the same answers on
  ordinary data but was a second thing to keep in step with the form, and it
  outranked the seller whenever their only figure sat in the "wrong" field.
  Adding an area to a type is now a one-word change in the type table.
- **The plain total is consulted only when the breakdown says nothing.** For a
  type with a breakdown the form does not show that box, so what sits in it is
  a figure the seller was not looking at — the previously stored total, or the
  AI's guess from photos. Letting it compete would mean a seller who *lowers*
  a villa's plot from 1500 to 1200 silently saves 1500 again. Last in line, it
  still keeps an older listing whole: one that states only a plain total, from
  before its breakdown was asked for, reads exactly that rather than 0 m².
- **The whole property first, the part inside it second.** A house or villa
  resolves to `landArea` before `buildingArea`, a flat to gross before net. The
  headline figure is the extent of what is being sold; the narrower measurement
  is detail shown beneath it. Note this is also what price-per-m² divides by,
  so a villa is priced against its plot, not its footprint.
- **A zero is "not measured", never "0 m²".** Types with no breakdown (parking,
  land) can still have nothing on file; the cards and detail page drop the stat
  rather than print a measurement nobody gave.
- **The stored field is the source of truth, and has to be made to say so.**
  Search, the area sorts and price-per-m² run in MongoDB against `sqft` and
  read nothing else, so a row the pages render correctly is still missing from
  "50 m² and up" if the stored value disagrees. The resolver keeps the screens
  honest, but it is a safety net, not the answer: the schema hook writes the
  right value on every future write, and `backfillPropertyAreas` brings the
  existing rows up — filling blanks by default, and with `--resync` also
  correcting a stored total that contradicts its own breakdown.

---

## Sticky Bottom Action Bar

Mobile-only companion to the desktop `PropertyContact` sidebar.

```
PropertyDetailsPage (mobile viewport)
  └── Fixed bottom bar [lg:hidden]
        ├── Agent avatar  ← onError fallback to initials + ripple-ring animation
        ├── Call button   ← tel: link
        └── Schedule Tour ← opens own ScheduleViewingModal instance
```

Visibility rules:
- Hidden when `isOwner === true`
- Hidden when `property.status === 'sold'`
- Hidden on `lg:` and above (sidebar takes over)

---

## External Listing Feeds — Review Before Publish

A user's own feed (RSS, JSON, XML, JSON-LD, custom API or an HTML scrape) is
parsed heuristically, and it regularly gets a price, an area or a city wrong.
So **nothing a user-owned feed fetches goes live on its own**: every fetched
listing waits in the owner's review queue ("Imported Drafts" account tab)
until they publish it.

```
Sync now / scheduled run
  └── runSource(source)                      listingIngestService — adapter → normalize()
        ├── source.userId unset (admin feed) → upsert Property directly (unchanged)
        └── source.userId set                → queueForReview()            importReviewService
              ├── not on the platform yet     → ImportedListingDraft kind:'new'
              ├── live, feed values changed   → ImportedListingDraft kind:'update'
              │                                  (changedFields: current vs incoming)
              └── live, unchanged             → touch sourceFetchedAt only

Imported Drafts tab (ImportReviewQueue)
  ├── card list · bulk publish/reject · feed filter · Rejected tab (restore)
  └── full-size review (ImportDraftDetail, full-screen Modal)
        ├── GET /listing-sources/review/:id  → draft + `listing` (owner/scrape fields stripped)
        ├── toPreviewProperty(draft, patch)  → transformBackendProperty (ingestion boundary)
        ├── DraftListingPreview              → PropertyGallery · PropertyPhotos · PropertyInfo
        │                                      · RentalTermsSection · PropertyMapLink
        ├── new draft → "Edit in listing form" (below)
        ├── update draft → quick DraftEditForm beside a preview that follows every keystroke
        └── Publish → PATCH unsaved edits → POST …/accept → next draft in the queue

New draft → the regular create-listing page
  ├── useOpenDraftInListingForm  → AppState.importDraftToPublish { draftId, property }
  ├── CreateListingPage          → useImportDraftPrefill() → GeminiDescriptionGenerator prefill
  ├── useListingForm(null, prefill) — seeded like an edit, submitted as a NEW listing
  │     (all fields, photo tags, map pin, own uploads, validation, limit checks, preview)
  └── prefill.onCreated(created) → POST …/review/:id/link { propertyId }
        stamps source/sourceListingId on the listing, marks the draft accepted,
        and the post-publish redirect lands back on Imported Drafts
```

Key decisions:
- **Drafts are their own collection, not `Property` with `status: 'draft'`.**
  Search, the map, sitemaps, "My Listings" and the listing-count recounts all
  read `Property`; a separate `ImportedListingDraft` means an unreviewed
  listing can't leak into any of them, however they filter.
- **One draft per (source, sourceListingId), decided once.** `incomingHash`
  fingerprints the feed's reviewable values: a listing the owner rejected, or
  an update they accepted with their own corrections, is not re-queued until
  the feed actually sends something different. Rejected new listings stay
  rejected (the owner can restore them).
- **The owner's edits win over re-syncs.** A pending draft the owner edited
  (`editedAt`) keeps their values; the feed's latest values only go to
  `original`, which the editor shows as "Feed: …" next to each changed field.
- **The preview is the real listing page.** The full-size review composes the
  same shared property components as the published page (and as the seller
  flow's `ListingPreview`), fed through `transformBackendProperty`, so what the
  owner approves is what buyers get. There is no separate "draft" renderer to
  drift out of sync.
- **A new draft is edited in the create-listing form, not a lookalike.**
  `useListingForm` takes an optional `prefill` that seeds the form the way an
  edit does but still submits through `createListing`, so an imported listing
  gets every field, check and step a hand-typed one does, and nothing needs
  re-implementing when the form grows. The quick editor stays only for feed
  *updates*, where a handful of changed values are being confirmed.
- **Linking, not re-creating.** The listing created by the form carries no
  feed identity of its own; `…/link` stamps `source`/`sourceListingId` (and the
  feed's original photo URLs) onto it, so the next sync diffs it against the
  feed instead of queueing the same item again. A failed link is surfaced but
  never undoes the created listing.
- **Publishing saves first.** Unsaved quick edits are what the live preview
  shows, so the publish button saves them before accepting.
- **The limit is charged at publish.** `listingLimitService` is checked when a
  draft is accepted (`LISTING_LIMIT_REACHED`), not when the feed is fetched —
  fetching creates nothing. Title and city are required to publish; other
  gaps (price, address, area, photos, map pin) are warnings.
- **Walking the queue.** `useDraftViewer` moves to the next draft after each
  decision and pages across the 20-per-page boundary; drafts decided in the
  current session are skipped until the list refetches, so a fast reviewer
  can't be shown a listing they just published.

Backend: `models/ImportedListingDraft.ts`, `services/importReviewService.ts`,
`services/importReviewFields.ts` (diff, fingerprint, patch validation),
`controllers/importReviewController.ts`, routes under
`/api/listing-sources/review`. Frontend: `src/features/listing-sources/`
(`api/importReviewApi.ts`, `hooks/useImportReview*.ts`, `hooks/useDraftViewer.ts`,
`hooks/useDraftForm.ts`, `hooks/useDraftListingForm.ts`, `components/review/`),
keys in `importReviewKeys`; the prefill hook-in is `ListingPrefill` in
`src/features/seller/components/useListingForm.ts`.

### Feed setup and runs

```
Add-feed wizard
  ├── FeedFormatGuide         template (schema.org RealEstateListing JSON · plain XML), copy/download,
  │                           needed / recommended fields, tips, request for the web developer
  ├── POST /listing-sources/detect → DetectResult (+ coverage: which important fields the sample has)
  └── FeedCoverageList        found / missing, warns when a field needed to publish is missing

Save (create / update, user and admin)
  └── feedConfigOrRespond()   checkAdapterConfig(type, adapterConfig)        listingAdapters/adapterConfig.ts
        ├── brings old spellings up to date (url → endpoint, params → query), fills idPath
        └── refuses what can't run: 400 { code: FEED_CONFIG_INVALID, errors: [{ field, code, message }] }

Fetch / import (minutes for a big site)
  ├── POST …/:id/preview        → 202 job   GET …/:id/preview/:jobId   found / read counts → listings
  ├── POST …/:id/confirm-import → 202 job   GET …/:id/import/:jobId    counts, recent items → stats
  └── useJobPolling (2 s, TanStack Query) fills the feed row, dock card and progress window
```

- **Settings are checked where they're saved, and again before a run.** Only
  what can't be worked out is required (where to fetch from); the listings
  list is located in the response and ids come from the usual id fields when
  no path is set. Adapters call `usableAdapterConfig`, so a feed saved before
  the check fails with a `FeedConfigError` whose code the page translates
  (`listingFeeds:configError.*`) and stores as `lastErrorCode`.
- **Feed setup data is not HTML-escaped.** `xssSanitizer` skips `sampleJson`,
  `inlineJson`, `adapterConfig` and `fieldMap`: machine data the server parses
  and never renders. Escaping their quotes broke every pasted JSON sample.
- **The templates are tested.** `feedTemplate/listings-template.json|xml` are
  shown in the wizard and run through detection, the adapter and the field
  mapping by `feed-template.test.ts`; every field must import.
- **Long work runs as a job.** Fetching every page and importing hundreds of
  listings outlive a request behind a proxy, and the socket isn't relied on:
  `services/backgroundJobs.ts` keeps jobs in memory (per server process),
  the page polls them.

---

## My Listings — loaded in chunks

An agent can have hundreds of listings, so **My Listings never fetches them all
at once**: it shows the first 20 and loads the next 20 as the seller scrolls.

```
MyListings (components/shared/MyListings.tsx)
  └── useMyListingsInfinite(filters)                 src/features/properties/hooks/
        └── useInfiniteQuery  propertyKeys.myListingsPages(filters)
              └── getMyListingsPage({ offset, limit: 20, status, listingType, role, search })
                    └── GET /api/properties/my/listings?offset=&limit=&…
                          ├── $match seller + filters, $sort status group → newest renewed/created
                          ├── $skip/$limit → ids → find + populate (same shape as before)
                          └── counts (all / sale / rent / private_seller / agent) on offset 0
```

- **Filtering, search and sort run on the server**, so each chunk is in the
  final order and the tab counts cover every listing, not just the loaded ones.
  Search is debounced (300 ms) and regex-escaped.
- **Infinite scroll**: an `IntersectionObserver` sentinel under the list (600 px
  ahead) calls `fetchNextPage`; a "Load more" button is the fallback.
- **Optimistic updates** go through `setListings` / `setCounts`, which patch
  every cached chunk. The next offset counts only loaded listings that still
  match the filters, so marking one sold under "Active" doesn't skip a listing.
- Without `limit` the endpoint still returns every listing (analytics and
  promotions use that).

---

## Unfinished Listings — kept for 3 days

A seller who leaves the create-listing form (back button, navigation, closed
tab) doesn't lose their work: **a new listing is autosaved on the device and
restored when they come back, for 3 days.**

```
useListingForm (new listing only — not edits, not imported prefills)
  ├── on open:   loadListingDraft(userId:sale|rent) → restore fields, photos, floor plans
  │              → amber "We restored your unfinished listing" banner + "Discard and start over"
  ├── on change: saveListingDraft (debounced 800 ms, steps init/form/preview)
  ├── on leave:  save immediately (unmount + pagehide)
  └── on publish (step 'success'): clearListingDraft
MyListings
  └── useUnfinishedListingDrafts → "Unfinished sale/rental listing" banner (Continue / Discard)
```

- Storage is **IndexedDB** (`src/features/seller/utils/listingDraftStorage.ts`)
  so photo `File`s are kept as-is; hosted photos are kept by URL, `blob:` URLs
  never. Drafts older than `LISTING_DRAFT_TTL_MS` (3 days) are deleted on read.
- One draft per user per kind (sale / rent). It lives on that device only and
  does not count toward listing limits — it is not a server `draft` listing.
- Every call is a no-op where IndexedDB is unavailable; a draft is a
  convenience, never a reason for the form to fail.

---

## Sold & Rented History — Neighbourhood Prices

Homes that sell or are let **stay on the site for good**: they are the price
history of their street. Searches can show them, and every property page
compares the home with what the homes around it ask, sold for and let for.

```
Search (buy · rentals · luxury villas)
  └── ListingStatusToggle  src/components/shared/   filters.saleStatus: available | closed | all
        ├── filterProperties (utils/propertyUtils.ts)   available = on the market · closed = sold or let
        └── GET /api/properties?saleStatus=…            asked for by area, like every other filter
Map pins
  └── src/shared/map/closedListing.ts → muted "Sold €…" / "Rented €…" pill (Leaflet + Google)
        └── villaMarker.ts VILLA_STONE → closed luxury villas keep their pin, in stone

Property page → NeighborhoodPrices (src/features/property-details/components/area-prices/)
  └── useAreaPrices(id) → propertyKeys.areaPrices(id)
        └── GET /api/properties/:id/area-prices        getAreaPrices (propertyController)
              ├── basisFor(listingType, rentPeriod)      services/areaPricesService.ts
              ├── nearby: 1 → 2 → 4 → 8 km until 8 homes, then wider types
              ├── closedEvents: the sale, or every let (rentalHistory + current)
              └── neighbours · stats · 12-quarter trend
  └── useAreaFormat(basis) → units + labels for AreaPriceSummary · PriceStrip
        · NeighborhoodPriceMap (lazy, Leaflet) · NeighbourList · AreaPriceTrendChart
```

What is compared — the **basis** — follows the listing, so prices are only
ever compared like with like:

| Listing | Compared on | Compared with |
|---|---|---|
| For sale | € per m² | other homes for sale and sold |
| Rent per month or week | rent per m² per month (weekly × 4.33) | monthly and weekly lets |
| Rent per day (short stay) | price per night | nightly lets only |
| Luxury villa | as above, by its listing type | luxury villas, then ordinary villas — never flats |

Key decisions:
- **Nothing is deleted on sale.** The `cleanup:sold` script that removed sold
  listings after 24 hours is gone. Default search still shows homes on the
  market plus anything sold in the last day; older sales and current lets
  appear when the visitor asks. The rentals page defaults to "Both", as it has
  always shown homes that are let.
- **Rent history comes from `rentalHistory`.** A rental goes back on the
  market when its lease ends, and its past lets (start date, monthly rent) are
  what the "Rented" figures and trend are built from. Only those two fields are
  ever selected — tenant names and notes never leave the server.
- **One status value covers sold and let** (`closed`): the listing type
  already separates the markets, and the villas page shows both at once.
- **Sold prices are the last asking price.** The site records no separate
  final sale price.
- Photos of sold listings are still removed after `MEDIA_RETENTION_SOLD_YEARS`
  (see *Lifecycle* below); the listing and its price stay.

---

## Area Insights — Air, Noise, Traffic & Zone Dynamics

Cards on every property page that say what living and buying in the area is
like. All work from the listing's coordinates and never block the page.

```
Neighbourhood section (src/features/property-details/components/area-insights/)
  ├── AirQualityCard → useAirQuality(id) → propertyKeys.airQuality(id)
  │     └── GET /api/properties/:id/air-quality     getPropertyAirQuality
  │           └── services/airQualityService.ts
  │                 ├── seasonWindows: latest full summer (Jun–Aug) and winter (Dec–Feb)
  │                 ├── Open-Meteo air-quality API (Copernicus CAMS): hourly european_aqi + pm2_5
  │                 └── cache: ~5 km grid cell, 7 days
  ├── NoiseCard   ┐ useSurroundings(id) → propertyKeys.surroundings(id)   (one request for both)
  └── TrafficCard ┘   └── GET /api/properties/:id/surroundings   getPropertySurroundings
                            └── services/surroundings/
                                  ├── surroundingsService.ts  from the home's pin (~1 m); memory + Mongo (AreaInsightCache, TTL 30 days)
                                  ├── vectorTileClient.ts     OpenFreeMap vector tiles (z14 roads/poi, z10 airports), ~0.2–1 s
                                  ├── tileSources.ts · roadLines.ts · tileMath.ts   tiles → noise sources and map road lines
                                  ├── osmSources.ts           Overpass answer → sources (fallback when tiles fail)
                                  ├── surroundingsWarmer.ts   new listings / moved pins looked up ahead (models/hooks/surroundingsWarmup.ts)
                                  ├── overpassClient.ts       hedged across mirrors: next joins after 3 s, first answer wins
                                  ├── osmSources.ts           OSM roads/rail/airports/bars → sources + distance
                                  └── noiseModel.ts           estimateNoise (day/night dB) · estimateTraffic
        TrafficCard → traffic/TrafficExplorer: day pattern chart · weekday/weekend + hour slider
                      · TypicalTrafficMap (lazy Leaflet, roads coloured for that hour) · TrafficMapDialog (full screen)
Area prices section → ZoneDynamicsCard (shares useAreaPrices — no extra request)
  └── area-prices response .dynamics = buildZoneDynamics(neighbours)   services/zoneDynamicsService.ts
        └── months of supply = on the market ÷ (closed in last 12 months / 12)
```

Shared pieces: `InsightCard` (frame, icon, title, ⓘ), `InsightStatus` (no data
/ failure with `role="alert"` and *Try again*), `InfoPopover` (the ⓘ: Esc via
`useEscapeLayer`, click outside, slides back on screen), `BandBadge`;
`backend/src/utils/promiseCache.ts` (TTL cache that shares in-flight calls and
never caches a failure) and `utils/coordinates.ts` (`hasUsableLocation`).

| Answer | Card shows |
|---|---|
| `status: 'ok'` | air: AQI per season · noise: dB day and night, main sources · traffic: level, nearest main road |
| `status: 'no-location'` / `'no-data'` | a plain sentence, no retry |
| 503 (provider down) | `role="alert"` message with *Try again* |
| dynamics `ok` / `insufficient` | verdict, buyer → seller bar, figures in the ⓘ / a sentence |

Key decisions:
- **European AQI, not US AQI**: the EEA scale (0–20 good, 20–40 fair, 40–60
  moderate, 60–80 poor, 80–100 very poor). **Seasonal averages**: a buyer
  needs the typical summer and the heating-season winter.
- **Noise is an estimate, and says so.** Roads and railways are line sources
  (reference level at 10 m, −3 dB per doubling, −2 dB per 100 m for buildings),
  airports and venues point sources; levels add on an energy basis over a
  quiet-town background (42 dB day, 33 dB night). Each named road counts once,
  however many OSM pieces it has. Bands: day 45/55/65 dB, night 35/45/55 dB.
- **Ids**: property ids leave the API encoded (16 characters, see
  `utils/idObfuscation.ts`). The hooks accept that form and raw ObjectIds
  (`hooks/isPropertyId.ts`), and `validatePropertyId` lets through whatever
  `resolveId` decodes; checking for raw ObjectIds only had left price
  history, area prices and these cards without data on real pages.
- **Measured from the home's own pin**, rounded to ~1 m. Main roads, rail and
  tram within 500 m, ordinary streets (residential, unclassified, living
  street) within 150 m: the traffic card names the street the home is on and
  the nearest main road, and the home's own street counts towards its noise.
- **Vector tiles first.** OpenFreeMap's OpenMapTiles vector tiles (free, no
  key, commercial use allowed, CDN) answer in ~0.2–1 s; the same lookups on
  public Overpass took 17–60 s. Measured live: Tirana, Korçë, Budva and the
  Tirana airport area give the same results as Overpass did. Overpass is only
  the fallback when tiles cannot be read. `OPENFREEMAP_TILEJSON` can point at
  another OpenMapTiles source. Road shapes within ~600 m travel with the
  report (5–30 KB) for the traffic map.
- **Traffic is a typical pattern, not live.** Free per-street historical
  traffic does not exist, so busyness = road class × the standard hourly
  shape of urban traffic on weekdays (08:00 and 15:00–18:00 peaks) and
  weekends (11:00–17:00) — `traffic/trafficProfile.ts`; the card says so.
  No Google traffic layer, so no Maps billing for it.
- **Overpass is slow, so no page waits on it.** Measured live (Nov 2026):
  public servers took 17–19 s even for a one-node query, overpass-api.de reset
  connections from cloud hosts, two mirrors did not answer within 30 s.
  `getSurroundingsWithin` waits 8 s; if the lookup is not done the API answers
  `{ status: 'pending' }` (`Retry-After: 2`) and the lookup carries on in the
  background: hedged across four mirrors (next joins every 6 s, 45 s each,
  first good answer cancels the rest). `useSurroundings` polls every 2 s, at
  most 24 times, then offers *Try again*. Reports land in `AreaInsightCache`
  (bump `MODEL_VERSION` when the model or query changes), so a home is looked
  up once a month and every later visit is instant.
- **Usage limits** (checked Nov 2026). Open-Meteo: free for non-commercial
  use only (~10,000 calls/day); a commercial site needs a paid plan and
  `OPEN_METEO_API_KEY`. Air quality is stored in `AreaInsightCache` too, so a
  ~5 km cell costs 2 calls per week at most. Overpass public servers: no hard
  quota, but about 10,000 queries/day for occasional use and roughly 100/day
  for regular automated use, no uptime guarantee — self-host or pay for heavy
  use. Google Maps: 10,000 free map loads a month (Essentials), then billed;
  the live traffic map loads only on request.
- **Warm-up**: a new listing or a moved pin is looked up in the background
  (`surroundingsWarmer.ts`), one at a time, 5 s apart, at most 1,000 a day
  (`SURROUNDINGS_WARM_DAILY_CAP`, `SURROUNDINGS_WARM_INTERVAL_MS`); lookups
  read CDN tiles, Overpass only as a fallback. Off under tests.
- **Hardening**: a failed lookup is remembered for 30 s (`createPromiseCache`
  `failureTtlMs`), so a burst of visits cannot hammer a provider that is down;
  outbound calls cap response size (`maxContentLength`) and never follow
  redirects; the tile URL from the remote TileJSON is only used on the same
  https host (`isTrustedTemplate`, SSRF). All `/api` routes sit behind
  `limiterFor('general')`, and lookups exist only for real listings, each place
  once per cache period. OSM names render as text, never HTML.
- **Page menu order and "you are here"** come from the layout, not the list
  (`sectionPositions.ts`): sections are ordered by where they sit, and the
  current one is the last to reach the line under the header — sticky
  sidebar sections (always on screen) never count, a nested section wins a
  tie with its parent, and at the very bottom the lowest visible one wins.
- **No secrets in logs**: outbound failures are logged through
  `describeHttpError` (status, code, message) — never the axios error, whose
  config carries URLs, query strings (the Open-Meteo `apikey`) and headers.
- **What leaves the server**: only coordinates. Open-Meteo gets the pin snapped
  to ~5 km; Overpass mirrors get the listing's public pin (~1 m). No user data.
  `maps.mail.ru` is the last mirror; drop it with `OVERPASS_URL` if its
  jurisdiction matters. The Google Maps key ships in the frontend by design and
  must be restricted by HTTP referrer in Google Cloud.
- **Page menu**: Air Quality, Noise and Traffic follow Neighborhood, Zone
  Dynamics follows Area Prices (`PropertySectionNav`). Each card carries its
  own `data-section`; the menu re-checks on DOM changes (batched, at most
  every 250 ms — maps change the page on every pan), so a section that
  appears once its data loads gets its bookmark then.
- **Typical traffic comes from road class and distance** (a primary road
  within 150 m is busy); **live traffic is Google's**, loaded only when asked,
  because every map load is billed.
- **Licensing and load**: Open-Meteo's free host is non-commercial — set
  `OPEN_METEO_API_KEY` for the commercial one. Overpass is a shared public
  service — set `OVERPASS_URL` for a paid or self-hosted instance. Sources are
  credited in each card's ⓘ (Copernicus CAMS, © OpenStreetMap contributors).
- **Zone dynamics**: under 4 months of supply → seller's market, over 7 →
  buyer's; rentals read landlord's / tenant's market. Laid out as a plain
  section (title + ⓘ, verdict, explanation, bar); the figures sit in the ⓘ.

---

## Residences (Developments)

New-build residences live in `src/features/developments` (API, hooks, types,
validation and `components/{dashboard,public,scene,shared}`) with thin
controllers and services under `backend/src/services/developments`. The full
design — data model, endpoints, permission matrix, the interactive explorer and
how-tos — is in [`docs/RESIDENCE_EXPLORER.md`](docs/RESIDENCE_EXPLORER.md).

- Form pieces used by more than one form live once: `components/dashboard/details/`
  holds `LocationFields` (+ `useLocationFields`), shared by *Create residence* and
  *Residence details*, and `AmenitiesInput`.
- Edit forms send only changed fields (`detailsDraft.changedFields`), so a save
  never overwrites a teammate's change to a field the form didn't touch.
- The public page is told in chapters (`components/public/story/`): about, gallery,
  apartment types, details, specifications, construction timeline, payment plan,
  amenities, buildings, homes, location (with what's nearby) and a contact form. The
  residence profile behind four of them is described in `docs/RESIDENCE_EXPLORER.md` §7b-11b.
- Validation returns i18n keys (`validation/developmentValidation.ts`); the server
  repeats every check (`developmentService.normalizeAmenities/normalizeContact`).
- **Server refusals carry a code, never shown as English.** Every 4xx from the
  residence API is `{ message, code, details: { field?, params? } }`: services
  throw `ValidationError(message, { code, field, params })` (and the same for the
  not-found / forbidden errors, `errorMeta.ts`). `message` is for logs only.
  - The client reads it with `utils/apiError.readApiError` (httpClient puts the
    body in `err.details`, so the field is at `err.details.details.field`) and
    shows it with `hooks/useApiErrorText`: the code's text from
    `developments:apiErrors.<CODE>` with its params, or a text for the HTTP
    status (`apiErrors.status.*`, "offline" when the request got no answer).
  - A `field` that is a form field puts the text next to that field
    (`role="alert"`, `aria-describedby`); otherwise it is the form-level message.
  - `apiErrorText.test.ts` scans the backend for codes and fails when one has
    no English text or any of the 10 locales lacks its key.
  - Residence notifications store English plus `data.textKey`/`textParams`;
    the bell shows `developments:notices.<key>` (`shared/utils/notificationText`).
    Emails are still sent in English (no stored user language).
- **Residence Pass:** creating is free, and the first publish starts a 15-day
  public trial. After it, a pass (12 months, 5 buildings) or the owner's
  premium plan keeps the residence public.
  - The rules are pure functions in `billing/residencePlan.ts`.
  - Every public query uses `publicResidenceFilter()`.
  - The building limit is enforced in `createBuilding`; an admin can override it.
  - Agencies get one free residence per subscription year, public while
    subscribed plus a 15-day grace (`billing/agencyResidences.ts`).
  - The numbers come from the `Product` documents (`residenceTerms()`), so the
    admin pricing screen changes both the rules and the texts.
  - Admin › Residences (`features/admin/components/residences/`) sets building
    limits, gives passes and adds agency free residences.
  - See *Residence Pass* in `docs/RESIDENCE_EXPLORER.md`.

## Balkan Explorer — "Explore the Balkans" on the home page

`src/features/balkan-explorer/` — a dotted regional map, a country list, a
details card and a compact search, driven by one selection. It follows the
layered layout of `features/financing` (`domain/` pure, `data/`, `presentation/`,
`tests/`, a lazy entry), because that is the modular pattern this repo has.

```
balkan-explorer/
├── index.ts                      # curated re-exports only (the eager fallback, search-path helper, types)
├── BalkanExplorerSection.lazy.ts # lazy entry: section + map code are one chunk
├── domain/                       # no React, fetch or i18n
│   ├── explorerCountries.ts      # the ten countries, derived from BALKAN_COUNTRIES (no second list)
│   ├── mapProjection.ts          # Mercator over REGION, focus view, arcs, dot runs
│   ├── explorerSearch.ts         # controls → /search or /rentals URL (via paths)
│   └── explorerStats.ts          # sale + rent market overviews → per-country figures
├── data/
│   ├── balkanMapGeometry.generated.ts  # outlines, label anchors and dots (generated, see below)
│   └── balkanMap.ts                    # typed accessors, memoised dot paths
├── presentation/{components,hooks}
└── tests/
```

- **Map**: inline SVG, no tiles, no map engine, no extra requests. Geometry is
  Natural Earth 1:10m (public domain), generated by
  `scripts/generate-balkan-map.mjs` into one bundled file (≈71 KB, ≈24 KB gzip,
  inside the lazy chunk). Kosovo is its own country, as everywhere in the app.
  If `REGION` in `domain/mapProjection.ts` changes, re-run the script (a test
  fails if the two drift).
- **Data**: `useCountryStatistics` reads the two existing market overviews
  (`GET /market-pages/sale` and `/rent`, `useMarketHub`): two requests however
  many countries, cached server-side (`apiCache`) and client-side, sharing the
  market pages' query keys. Loading, error and "no listings" are three different
  states (`ExplorerStats`). Developments are not counted: no aggregate exists.
- **Search**: the country selected on the map *is* `filters.countryKey`.
  Search builds `/search?country=&city=&propertyType=` (sale) or the same on
  `/rentals` (rent) — the URL alone carries the search. `/rentals` reads those
  parameters through `rentalFiltersFromUrl`.
- **Motion**: entrance plays once on first view (~1.8 s, never blocks input);
  the camera is a spring on four motion values; travelling lights are SMIL
  `animateMotion` and are removed while off screen or with reduced motion.
- **Theme**: `.bx-scope` tokens in `index.css`; a dark set applies under an
  ancestor `.dark` / `data-theme="dark"`. The app itself is light-only today.
- **Analytics**: `explorer_section_viewed`, `_country_selected`, `_city_selected`,
  `_search_submitted`, `_properties_explored`, `_map_opened` through
  `trackEvent` (no-op until consent). Never hover.

## Market Landing Pages — "property for sale in {country | city}"

Search engines and AI answer engines (ChatGPT, Claude, Gemini, Perplexity,
Copilot) rank pages that answer "property for sale in Tirana". A filtered map
URL (`/search?country=Albania`) cannot be that page: Cloudflare Pages ignores
the query string, so crawlers got the empty app shell. These pages are real
URLs with real content, in all ten languages:

```
/:lang/property-for-sale                  every country, busiest first, with its biggest cities
/:lang/property-for-sale/:country         e.g. /en/property-for-sale/albania
/:lang/property-for-sale/:country/:city   e.g. /sq/property-for-sale/albania/tirana
/:lang/property-for-rent/…                the same for rentals (nightly stays excluded)
```

**One response, two renderers.** `GET /api/market-pages/:deal[/:country[/:city]]`
(`backend/src/services/marketPages/`) returns the page: live listing count,
asking-price median, typical range (10th–90th percentile), median price per m²,
property-type mix, up to 24 listing cards (our own listings first), and the
cities to link to. The React page (`src/features/market-pages/`) and the
crawler HTML (`functions/_market-pages.ts`, for every crawler in
`CRAWLER_USER_AGENTS`) render that same response with the same text builders
(`utils/marketPageText.ts`, `utils/marketJsonLd.ts`), so a crawler reads what a
visitor sees.

- **Cities** come from the listings: spellings of one city merge into one page
  (`Tiranë`, `tirana` → `/tirana`, via the importer's `canonicalCity`), and
  values that are not place names ("Load more", addresses) never become a page.
- **Indexing threshold.** A page is `noindex` and left out of the sitemap until
  it has `MIN_INDEXABLE_LISTINGS` (5) of our own listings — not imported, with a
  description, the same rule as the listings sitemap (`utils/indexableListing.ts`).
  Below that it still works for visitors.
- **Prices are asking prices** of live listings, labelled as such, shown only
  from `MIN_PRICE_SAMPLE` (3) priced listings; "price on request" and areas
  under 15 m² are left out.
- **No dead ends.** A city with no listings is a 404 that offers its country's
  page; an unknown country or malformed URL offers the overview; a failed load
  offers "Try again" and the map search. Mixed-case URLs redirect to lower case.
- **Words.** `marketPages` namespace in all ten locales. Serbian, Croatian,
  Bosnian, Montenegrin, Bulgarian, Macedonian, Albanian and Greek use the dash
  form ("Nekretnine na prodaju – Tirana, Albanija") because place names after
  "in" would need case endings the app cannot inflect.
- **Sitemap.** `/sitemap-listings.xml` lists the indexable market pages in every
  language with hreflang alternates (capped so the file stays under 50,000 URLs).

### Property prices page — a source to cite

`/:lang/property-prices` is the table journalists, analysts and answer engines
can quote: for every country and each city with at least 10 live listings,
the median asking price, median price per m², median monthly rent and rent
per m² (`GET /api/market-prices`, `services/marketPages/marketPriceTable.ts`).

- **Only defensible figures.** A median is shown from `PRICE_TABLE_MIN_SAMPLE`
  (10) listings; below that the cell reads "–". Rows use the market pages'
  merged city pages, so every city links to a page that exists.
- **Read once an hour.** One pass over all live listings, kept in a promise
  cache for an hour (a failure is retried after a minute); the HTTP cache keeps
  the JSON for an hour too.
- **Method and citation on the page**, plus a CSV
  (`/property-prices.csv`, proxied by a Pages Function from
  `/api/market-prices/csv`; cells that start with `=`, `+`, `-` or `@` are
  quoted so a spreadsheet does not run them).
- **schema.org `Dataset`** JSON-LD (creator, date, coverage, variables, the CSV
  as `DataDownload`), for Google Dataset Search and answer engines. Crawlers get
  the table as HTML (`functions/_market-prices.ts`). The page is `noindex` while
  no place has a figure.
- Linked from the footer ("Property prices", "Property by country"), the
  crawler navigation, `llms.txt` and the sitemap.

## AI providers — which feature runs on what

| Feature | Provider | Code |
|---|---|---|
| Neighbourhood insights, AI listing creator (photos → form), listing distances | Claude | `backend/src/modules/ai/` |
| AI search chat, saved-search names, room styler (images) | Gemini | `backend/src/services/geminiService.ts` |
| Property valuation, city market data | Gemini | `propertyValuationService.ts`, `cityMarketDataService.ts` |

- **Keys (backend env):** `ANTHROPIC_API_KEY` for Claude, `GOOGLE_AI_API_KEY` for Gemini. Without its key a
  feature answers 503; the others keep working.
- **Room styler provider:** Gemini by default. `ROOM_STYLER_PROVIDER=cloudflare` switches it to FLUX.2 klein on Cloudflare
  Workers AI (`services/roomStyler/cloudflareImages.ts`), which has a free daily allowance but only sees the photo below
  512x512. It needs `CLOUDFLARE_AI_TOKEN` (permission "Workers AI") and `CLOUDFLARE_ACCOUNT_ID` (or `R2_ACCOUNT_ID`).
  Compare providers on photos from disk with `npm run try:room-styler -- <style> <photo>` in `backend/`.
- **Model:** `claude-haiku-5-5`, chosen for cost. `CLAUDE_TEXT_MODEL` picks another one without a deploy.
- **Monthly budget:** `CLAUDE_MONTHLY_BUDGET_USD` (default 10, `0` switches Claude off) caps what the whole site
  spends on Claude per calendar month (UTC). Each call's cost is added to the `ClaudeSpend` collection; once the
  budget is spent the endpoints answer 503 `AI_BUDGET_REACHED` and sellers fill the form in by hand. When
  `CLAUDE_TEXT_MODEL` names a new model, add its price in `domain/spend.ts`; an unlisted one is counted at a high price.
- **One account's share:** no account, whatever its plan, may spend more than a tenth of that budget (429 `AI_ACCOUNT_LIMIT`).
- **Limits per plan** (`subscriptionConstants.ts`, or the product in the admin panel): a free account has 3 insights,
  90 listing photos, 3 chat messages and 3 room styles a month. `withMonthlyQuota` (`utils/monthlyQuota.ts`) takes the
  use in one database step *before* the AI call and gives it back if the call fails, so requests sent at the same
  moment can't pass the limit. Never check a counter first and raise it later. `limiterFor('ai')` (60 an hour) runs
  after auth, so it counts per account.
- **Input:** text from the browser goes into prompts only through `placeText` and `isAnswerLanguage` (`domain/requestText.ts`).
- **Cost:** each call logs its tokens, its price and the month's total. Photos are shrunk to 1024px before they
  are sent, because a photo is billed by its pixels.

## Search engines and AI crawlers — what they read

- **Rendered HTML for every crawler.** `CRAWLER_USER_AGENTS` (`functions/_og-utils.ts`)
  covers search engines and AI crawlers (OAI-SearchBot, ChatGPT-User, GPTBot,
  Claude-SearchBot, ClaudeBot, Claude-User, PerplexityBot, Perplexity-User, Meta,
  Mistral, DuckAssistBot, Amazonbot, CCBot …). None of them run JavaScript.
  Gemini reads Google's index; Copilot reads Bing's.
- **A distinct title and description per language.** Prerendered pages take
  theirs from `src/i18n/locales/{lang}/seoPages.json`; listing pages word the
  text around the seller's title in the page language ("Apartament – Në
  shitje – Budva, Mal i Zi"). Ten language URLs with one English title were
  reported by Bing as duplicates. `llms-and-seo-text.test.ts` guards it.
- **`/llms.txt` and `/llms-full.txt`** are generated at build time
  (`scripts/lib/llms-text.mjs`) from the buying guides and the page list:
  language-prefixed links only, country facts with their official sources, no
  price or yield figures (the market pages carry live prices), no superlatives.
- **IndexNow.** Creating, editing, selling, renting, renewing or deleting a
  listing announces its URLs in every language plus its country and city pages
  (`indexNowOnSuccess` on the listing routes → `services/indexNow/`). Batched per
  minute, production only (`INDEXNOW_ENABLED=false` turns it off), never affects
  the request. The key is public by design and served at `/{key}.txt` from
  `public/`; `config/indexNow.ts` holds the same key and a test checks they match.
- **Brand names.** The organisation's JSON-LD lists "BalkanEstate",
  "BalkanEstate AI" and "Balkan Estate AI" as alternate names of BalkanEstateAI.

## Internationalisation (i18n)

**Library**: `react-i18next`
**Locales**: `src/i18n/locales/{lang}/{namespace}.json`

| Language | Code |
|----------|------|
| English  | `en` |
| Albanian | `sq` |
| Bosnian  | `bs` |
| Bulgarian | `bg` |
| Croatian | `hr` |
| Greek    | `el` |
| Macedonian | `mk` |
| Montenegrin | `me` |
| Romanian | `ro` |
| Serbian  | `sr` |

### Naming Convention — property stats
| Label | Correct key | Deprecated key |
|-------|-------------|----------------|
| Bedrooms | `features.bedrooms` | ~~`features.beds`~~ |
| Bathrooms | `features.bathrooms` | ~~`features.baths`~~ |
| Living Rooms | `features.livingRooms` | — |
| Area | `features.area` | — |

**Rule**: every new translation key must be added to all 10 locales simultaneously.

---

## Icon System (`constants/icons.ts`)

All icons are stroke-based SVG components built with `React.createElement` (the file uses `.ts` extension, not `.tsx`).

```ts
// Base wrappers
const Icon      // stroke icons  (fill="none", strokeWidth=1.5)
const SolidIcon // filled icons  (fill="currentColor")

// Property stat icons (24×24 viewBox, multiple <path> children)
BedIcon         // bed: headboard post, mattress, pillows, footboard
BathIcon        // bathtub: tub body, faucet pipe, drain legs
LivingRoomIcon  // sofa: backrest, armrests, cushion, divider, legs
SqftIcon        // expand arrows (area/m²)
```

---

## Illustration System (`src/shared/illustrations`)

Branded 3D pictures sit alongside the line icons above. Small functional
controls (close, arrows, chevrons, menu, form inputs) keep the line icons;
anything that names a thing — a room, a feature, a section, a status, a
destination — uses one of these. All are decorative (`alt=""`,
`aria-hidden`): the label next to them carries the meaning.

```
src/shared/illustrations/
├── index.ts                 # public API — import everything from here
├── types.ts                 # typed name unions + NAV_PICTURES / CATEGORY_PICTURES
├── assets.ts                # the only place that builds file URLs (+ softIconHtml)
├── components/              # one component per file
│   ├── DecorativeImage.tsx  #   the shared <img>: decorative, hides itself on error
│   ├── SoftIcon.tsx
│   ├── SpecIllustration.tsx
│   ├── NavPicture.tsx
│   ├── CategoryPicture.tsx
│   └── ListingTypePicture.tsx
└── generated/names.ts       # written by the generator — do not edit

public/images/illustrations/
├── soft/        *.svg   generated — scripts/illustrations/soft.mjs
├── spec/        *.svg   generated — scripts/illustrations/iso.mjs
├── nav/         *.webp  hand-made sidebar pictures
└── categories/  *.webp  hand-made home category pictures
```

```ts
import { SoftIcon, ListingTypePicture, type SoftIconName } from '@/src/shared/illustrations';
```

| Component | Used for |
|-----------|----------|
| `SoftIcon` | in-page icons: section headers, stat tiles, tabs, badges, filters, dashboards |
| `SpecIllustration` | isometric property-spec scenes (beds, baths, plot, amenities, distances) |
| `NavPicture` | sidebar, bottom bar, quick access — anything pointing at a sidebar destination |
| `CategoryPicture` | home page category tiles |
| `ListingTypePicture` | rent / buy, wherever a listing type is shown |

```bash
node scripts/illustrations/generate.mjs   # regenerate soft/ + spec/ SVGs and generated/names.ts
```

- **Import from the barrel only** (`@/src/shared/illustrations`), never from
  a file inside it.
- **Names are typed.** A misspelt name is a type error, not a broken image.
  Never write a path to these files by hand: components use the URL builders
  in `assets.ts`, and HTML strings for map popups use `softIconHtml(name)`.
- **Every file is checked.** `src/tests/illustrations.render.test.tsx` fails
  if any typed name has no file on disk.
- **A missing file hides itself.** `DecorativeImage` hides the image (keeping
  its box) if the file fails to load, so a dropped asset never shows a
  broken-image glyph.
- **No emoji as icons.** Use a `SoftIcon` next to the text instead, and keep
  emoji out of translation strings (typographic marks like ✓ ★ ✦ are fine).
- **Adding an icon:** draw it in `scripts/illustrations/soft.mjs` (64×64
  grid, `blob`/`tube`/`disc` helpers, existing tones), run the generator,
  and check it in `docs/illustrations-preview.html`.
- **Each scene hides the BalkanEstate two-tower mark** somewhere small; keep
  that when adding one.
- **Dock-style hover**: `.sidebar-dock` (sidebar) and `.category-dock`
  (category row, Quick Access) in `src/index.css` magnify only the hovered
  picture; both are off for touch and for `prefers-reduced-motion`.

---

## List / Map Switch (`LiquidGlassSwitch`)

- The orb and pill move by `transform` only (never `left`/`transition-all`), so
  the slide runs on the compositor.
- A tap updates the switch at once and calls `onChange` two animation frames
  later: the slide is already running when the parent mounts the map or swaps
  the list, so that work can't make the orb stutter.
- Orb icons all stay mounted and crossfade; transitions are off under
  `prefers-reduced-motion`.
- The switch is `touch-action: manipulation` with no tap highlight: two quick
  taps switch twice and never trigger iOS double-tap zoom.
- **Panels** (Search, Rentals, Villas, phone and tablet only): the list panel
  carries `search-list-panel`, the map's inner wrapper `search-map-stage`, each
  with `data-shown`. The CSS in `src/index.css` slides the list off to the left
  while the map eases in from the right and fades up (transform and opacity
  only, so a tap mid-slide simply reverses it). The map stage is never scaled
  (it holds the WebGL map). A panel that has slid away goes `visibility:
  hidden` after the slide and its animations pause. Split view (lg+) is
  untouched; reduced motion gets a short crossfade.
- **iOS memory budget.** Safari kills the page ("A problem repeatedly
  occurred") when compositing memory runs out, and both panels stay mounted.
  So inside the list on phones `backdrop-blur` is switched off (each blur is a
  GPU buffer, a list holds hundreds), `PropertyImage` drops its blurred
  placeholder once the photo has faded in, and `HighlightedPropertyCard` mounts
  only the current, previous and next slide and pauses autoplay off screen.
  Once the list has finished sliding away (`useSettledHidden`), it gets
  `content-visibility: hidden`: still mounted, scroll kept, but not rendered.
- **One panel alive at a time (Search, phone and tablet).** The list's photos
  and the WebGL map with its pins cannot both live on an iPhone; keeping the map
  mounted behind the list is what crashed Map → List. `planPanels`
  (`features/search/utils/panelHandoff.ts`, pure) hands over in three steps:
  on the tap the slide starts and the leaving panel stays as it is (the slide
  shows real content and nothing heavy runs during it); once the slide is over
  (`PANEL_SLIDE_MS`, 450ms) the leaving panel is torn down; `PANEL_GAP_MS`
  (120ms) later, once that commit has painted, the arriving panel is built.
  Meanwhile the arriving panel shows a cheap placeholder: `ListPendingSkeleton`
  (card-shaped, no photos) or `MapLoadingVeil`. The timers are
  `useSettledHidden` with two delays per panel. `useListMemory` restores the
  list's scroll offset and paged-in depth (`initialVisibleCount` /
  `onVisibleCountChange` on `PropertyList`); the map restores its own view from
  `mapViewMemory`. Split view keeps the idle-deferred mounts unchanged.
- **Crash-loop guard.** Safari kills the page without running our code, so a
  crash can only be noticed on the next load. `useViewSwitchGuard` writes a
  `sessionStorage` marker when the switch is tapped and clears it after
  `SWITCH_SURVIVE_MS`, on leaving the page, or on `pagehide` (a refresh, a
  closed tab — never fired for a page the system kills, so a refresh never
  shows the notice); a marker found on load
  (`consumeSwitchCrash`, pure, in `features/search/utils/viewSwitchGuard.ts`)
  means the last page died mid-switch. That load opens on the list (not the
  map the app state defaults to), builds the map only when asked
  (`useDeferredMount(…, { idle: false })`) and says why in a toast
  (`search:ui.searchPage.recoveredFromCrash`). Storage that is missing or throws
  just turns the guard off. Rentals and Villas still use the older
  hide-only behaviour.
- **Lazy map code, revealed in one piece.** `LazyMap`
  (`features/map/components/LazyMap.tsx`) is what Search, Rentals and Villas
  render: `MapComponent` is its own chunk (`lazyWithRetry`, warmed at idle by
  `useWarmMap()`), inside a feature `ErrorBoundary`. `MapLoadingVeil` covers the
  map in `MAP_BACKDROP` (also the Google map's `backgroundColor`, so there is no
  seam) until the map calls `onReady` — Google: first `tilesloaded` and the first
  pins built; Leaflet and the timeout notice: at once — or `MAP_REVEAL_TIMEOUT_MS`
  passes, then fades it out (framer-motion, instant under reduced motion). The
  "Loading properties" pill is debounced by `useSmoothFlag` (shown after 150ms,
  kept at least 500ms) so short loads never flash it. Veil and pill are
  `pointer-events-none`: the switch, search bar and menu stay usable. During the
  list → map hand-over `SearchPage` keeps its own veil mounted (`covered=
  {mapPending}`), so it fades out over the map's veil instead of cutting.
  The list fades in over its skeleton (`PanelFadeIn`, opacity only).
- **Pins only around the view.** `/search` loads up to 3000 listings, and a
  pin is a DOM node plus a Google marker. `useGoogleMap` builds pins only for
  listings inside `markerArea` (`features/map/utils/markerArea.ts`, pure): the
  viewport padded by one viewport on each side, updated on idle. The area is
  sticky (a pan inside it changes nothing) and shrinks back after a zoom in, so
  the pins are let go. Listings outside it are still listed, searched and
  focusable; only their pin waits until the map comes near. This is why a page
  with a handful of listings (Rentals) never crashed while Search did.
- **Pins are built a slice at a time, with a loading state.** The first draw
  of the Google map used to build a DOM node and a marker for every listing in
  one loop, a long task and memory spike at the instant of the switch.
  `createAllMarkers` (`useGoogleMap.ts`) now hands them to `runInChunks`
  (`features/map/utils/chunkedWork.ts`, injectable scheduler, cancellable) 60 per
  frame, adds each slice to the clusterer without drawing, and draws once at the
  end. A build that throws stops there and shows the pins already made; a newer
  call cancels it. The first build happens under `MapLoadingVeil` (below). Rentals and Villas share
  `useGoogleMap`, so they get the chunked build too.
- **Map pins are built for the screen only.** The Google map clusters with
  `SuperClusterViewportAlgorithm` (`useGoogleMap.ts`): bubbles and pins exist
  only inside the visible area plus a margin. The whole-region algorithm put
  every listing in the Balkans on the map as its own styled element once zoomed
  in, which is too many layers for an iPhone.

---

## Split View — hiding the list (whole-page map)

On a desktop (split view) Search, Rentals and Villas show the list and the map
side by side. A tab on the map's left edge folds the list away so the map takes
the whole page; folded, the tab reads **Show list** with the number of results
waiting. One implementation for the three pages:

```
src/features/search/splitView/
  ├── listCollapse.ts      pure: isListCollapsed · splitListPanelClass · splitMapPanelClass
  │                              readCollapsedPreference · listCountBadge · SEARCH_LIST_PANEL_ID
  ├── tabMotion.ts         pure: the tab's springs and dock timing · the seam shade's timing
  ├── useListCollapse.ts   uiStore preference → { collapsed, toggle } (split view only)
  ├── ListCollapseTab.tsx  the edge tab: "‹" (hover: "Hide list ‹") ⟷ "Show list · N ›"
  ├── TabReveal.tsx        a part of the tab whose width springs between 0 and its content
  ├── SeamShade.tsx        the shadow the list casts on the map while it moves
  └── MapSearchDock.tsx    the page's own search box, floating on the map while the list is folded
src/app/store/uiStore.ts   isSearchListCollapsed — persisted (safeLocalStorage, partialize)
src/index.css @theme       --ease-split-open / --ease-split-close (springs as linear())
```

- **How it moves.** In split view the list panel is `absolute` on the left of
  the row (same 45% / 55% width as before) and the map is pushed right with
  `ml-auto`. Folding slides the list out with `translate` (its cards keep
  their width, so nothing re-lays out) while the map's `width` grows to the
  full row. The map resizes itself as it grows (Google Maps on its own;
  Leaflet through the `ResizeObserver` in `MapEvents`). With the list open the
  layout is identical to before at every size.
- **Springs, one curve for both edges.** The timing is a real spring from
  rest, sampled into CSS `linear()` (`--ease-split-*` in `src/index.css`):
  closing is critically damped (500ms, no bounce), opening lands with a ~1%
  overshoot (700ms). The transition takes the timing of the state it moves
  *to*, so the open classes time the opening and the collapsed classes the
  closing. List and map share the curve, so their edges stay within a pixel
  of each other on every frame, bounce included. Browsers without `linear()`
  get plain `ease`.
- **Depth.** The list's direct children slide 8% further than the panel and,
  coming back, start 60ms late (parallax: the content leads on the way out
  and settles a beat after the panel lands). `SeamShade` darkens the map's
  edge beside the moving list, peaking early and gone when it lands; it plays
  only on a toggle (`AnimatePresence initial={false}`), never on page load.
- **The tab docks.** Closing, the slim tab rides the seam; when the seam is
  ~85% of the way (`DOCK_DELAY_S`) it grows into "Show list" (`TabReveal`),
  its chevron flips, the count pops in, and a ring pulses once. Opening, it
  folds back at once. Hover or keyboard focus slides a "Hide list" label out
  of the open tab; a click resets the hover, so the label never appears
  under the pointer mid-animation. A press squeezes it (`whileTap`).
- **Search stays on screen.** The search box lives in the list's header, so
  folding the list used to take search with it. `MapSearchDock` floats the
  page's own box (Search: `SearchLocationBar`, Rentals: `UniversalSearchBox`,
  Villas: `VillaLocationBar`, each in the pill form its phone bar uses) at the
  map's top left while the list is folded. It edits the same `filters.query`,
  so what is typed on the map is in the header when the list returns. It
  drops in as the list docks and leaves at once when the list comes back
  (`searchDockMotion`), stops short of the floating header
  (`--floating-header-w`), and sits above the map's controls (z 1004) so its
  suggestions drop over them. Folded, the map panel publishes
  `--map-dock-h` (3.75rem); the map's top-left overlays (coordinates chip,
  climate legend, sun control, draw hint) add it to their `top`, so they
  slide below the dock. Unset everywhere else, so other maps are unchanged.
  A **Reset** button at the pill's end runs the page's own
  `handleResetFilters` (query, filters, drawn area, map back to the region),
  so starting over never needs the list back either.
- **Reduced motion** turns every part off: the panels jump (no CSS
  transitions), the tab changes instantly, and the shade and pulse are not
  drawn.
- **Folded means gone, not just moved.** After the slide the list is
  `invisible` (visibility transitions discretely, so it stays visible until
  the slide ends): out of the tab order and the accessibility tree, but still
  mounted, so its scroll and paged-in depth survive. The tab carries
  `aria-expanded` / `aria-controls` and stays the same button in both states,
  so keyboard focus never jumps.
- **The tab rides the seam.** It lives inside the map panel at `left-0`,
  vertically centred, so it moves with the map's edge during the slide. Its
  touch target is widened to 44px with a `before:` hit area.
- **Remembered, safely.** The choice is a per-device preference in `uiStore`
  (persisted, only this key). Storage is untrusted: `readCollapsedPreference`
  accepts only a real `true`, and `safeLocalStorage` swallows blocked or full
  storage so the toggle still works and simply isn't remembered.
- **Split view only.** `isListCollapsed(isSplitView, preference)`: phones,
  tablets and sideways phones keep the List / Map switch and never show the
  tab; widening the window again brings the folded state back.
- Tests: `listCollapse.test.ts` (pure rules and classes), `tabMotion.test.ts`
  (dock timing, reduced motion), `MapSearchDock.test.tsx` (search while
  folded, same query both ways), `ListCollapseTab.test.tsx` (the user flow,
  hover label, persistence, storage failure), `e2e/list-collapse.spec.ts`
  (all three pages, desktop and tablet).

---

## Responsive Layout — any device, either orientation

Breakpoints are width-based, so a phone held sideways (≥768px wide, ~360–460px
tall) gets the desktop shell: sidebar rail, floating header, split list/map.
Height is handled separately:

- **`landscape:` variant** (`src/index.css`) = `(orientation: landscape) and
  (max-height: 500px)`. Its JS twin is `SHORT_LANDSCAPE_QUERY` /
  `useShortLandscape()` in `src/hooks/useMediaQuery.ts` — keep them in step.
  Use `landscape:` to tighten padding, headline sizes and control heights; never
  to swap layouts.
- **Fluid root size** (`--fluid-root` in `src/index.css`, composed with the
  zoom compensation): on a short landscape screen the root follows the screen
  height (`clamp(75%, 3.1dvh, 87.5%)`, ≈12–14px); narrow portrait phones ease
  from 16px to 15px. Every rem-based size scales together, so text is tied to
  the screen, not fixed. Form fields follow it too (`maximum-scale=1` in the
  viewport meta stops iOS zooming on focus), and touch targets drop from 44px to 32px minimum in
  landscape.
- **Text size** follows both the browser zoom and the visitor's own font size.
  The root (`html` in `src/index.css`) multiplies the fluid size, the zoom trim
  (`useZoomCompensation`) and the device's text size (the `text-scale` meta tag
  in Chrome, `useDeviceTextScale` on iOS), the last capped at 1.3×. Px font
  sizes such as `text-[11px]` grow with it too: `config/scalableText.ts` turns
  them into `max(11px, 0.6875rem)` when the CSS is built.
- **Search controls are one toolbar row** on a sideways phone (mode switch,
  Filters, Search, Reset, Save; the filter panel opens as a full-width row
  below) and fold away on the first move down the results.
- **Listings go two (search) or three (rentals, villas) across** when the list
  is full-width on a sideways phone (`max-lg:landscape:grid-cols-*`).
- **Floating header** (`components/shared/Header.tsx`): short labels and
  avatar-only account button under `landscape:`, and `useHideOnScroll` slides it
  away while page content scrolls down (back on the way up, always near the
  top). The hook listens to every scroll in the capture phase and ignores the
  sidebar, menus and dialogs.
- **Sidebar rail width** is `--sidebar-rail-w` = `5rem + safe-area-inset-left`.
  The rail pads itself by the inset, so on a notched phone in landscape a flat
  5rem left the icons ~2rem. Anything placed beside the rail uses
  `md:pl-(--sidebar-rail-w)` / `md:left-(--sidebar-rail-w)`, never `md:pl-20`.
- **One panel at a time on a sideways phone.** `getSearchLayout()`
  (`src/shared/utils/searchLayout.ts`) returns `mobile` / `tablet` / `split`;
  any short landscape screen is `tablet`, even at 1024px+, so Search, Rentals
  and Villas show the List/Map switch and one full panel instead of a cramped
  split. The panels' `lg:` split widths are undone with `landscape:` classes,
  and the slide rules in `src/index.css` cover short landscape too. In tablet
  mode the floating search bar replaces the desktop list header (Rentals had
  neither on tablets before).
- **`--floating-header-w`** on `<html>` is published by the floating header
  (Subscribe / New / account): how much of the top-right corner it takes, 0
  when it isn't shown. Floating search bars pad their right side by it so they
  stop short of the header instead of sliding under it.
- **Search / Rentals / Villas list column**: on a short landscape screen the
  search controls (mode tabs, filters, header chips) fold away while the results
  scroll down and return on the way up, so the column shows listings, not
  controls.
- **Page heroes**: hero `h1`s carry `landscape:text-2xl/3xl` and hero wrappers
  `landscape:py-6/8`, so a hero never fills a sideways phone on its own.
- **Layering (z-index) — keep overlays aware of the chrome.** Sidebar rail 50,
  floating header 1001, full-screen sheets (the filter sheets on Search,
  Rentals, Villas) 1100, menu drawer 1300, dialogs 5000+, full-screen photos
  6000, the room styler over them 6100, sign-in window 8000, its Google/Apple
  progress window 8100, admin second step 9000, alerts 9999. The sign-in window
  can be asked for from anywhere, so it goes above whatever asked for it. A
  dialog that only sits beside the page (the cookie banner) carries
  `data-layer="none"`, or `isTopmostLayer` would give it the keyboard. A full-screen sheet
  sits above the rail and header (it can stay open while a phone rotates into
  the ≥768px layout that shows them); a fixed bar that should sit *beside*
  the rail (comparison bar, property action bar) starts at
  `md:left-(--sidebar-rail-w)`.
- **Login / sign-up** (`AuthModal.tsx`): one column everywhere (logo, title,
  fields, button, then Google/Apple). Phones get the whole screen, everything
  from 700px a centred card (`tablet:`). Up to 960px tall the card uses a small
  logo and tight gaps (`compact:`), so on every tablet, either way up, all
  fields and buttons show without scrolling. Both variants are in
  `src/index.css`. Zooming in never swaps the card's design: a zoomed window that is tall at
  100% keeps the roomy card (`data-tall-screen`), scaled to fit (`.auth-card`).
- **Centred dialogs** use `.dialog-fit` (`src/index.css`): capped at the visible
  height (minus notch and backdrop padding) and scrolling inside, so their
  buttons stay reachable at 360px tall. `Modal.tsx` already caps itself.
- **Dialogs with a form** use `DialogFrame.tsx` with `DialogButtons.tsx`
  (`src/shared/components/ui/`): the whole screen on phones, a sheet from
  tablets up; only the middle scrolls, so Cancel and Save are always in view.
- `e2e/responsive-layout.spec.ts` guards it: no sideways scroll on key pages
  from 360px phones to desktop in both orientations, and a compact header on a
  sideways phone.

---

## Open Houses & Auctions — optional dates on a listing

Both are **opt-in**: a listing without an open house or auction looks and
behaves exactly as before (no empty boxes, no badges, nothing extra sent).

| | Open house | Auction |
|---|---|---|
| What | Time windows anyone may drop by; visitors RSVP | Information only — date, online or in person, place or link, starting price, deposit note. Bidding happens elsewhere (bank, notary, auction house) |
| Stored in | `OpenHouse` collection (with `rsvps[]`) | `Property.auction` subdocument |
| Set by the owner | Listing form (new listings; a live edited listing gets the live manager) and My Listings → "Open house" | Listing form "Selling at auction" (new and edited listings) and My Listings → "Auction" (`PUT /properties/:id` with only `{ auction }`); `null` removes it |
| Rules | `backend/src/services/openHouse/openHouseRules.ts` | `backend/src/services/auction/auctionRules.ts` |
| Client mirror | `features/open-houses/utils/openHouseDraft.ts` | `features/auctions/utils/auctionDraft.ts` |

```
OpenHouse / Property.auction ──► listingEventDates.refreshEventDates()
                                    └─ Property.nextOpenHouseAt, nextEventAt   (indexed)
GET /api/properties
  ├─ hasOpenHouse · openHouseFrom/To (visitor's weekend) · hasAuction · auctionWithinDays
  ├─ sortBy=events-soonest (skips the promotion re-sort)
  └─ each card: nextOpenHouse + auction essentials incl. its link (sanitizer strips internals)
```

- **Search runs in the browser too.** `utils/propertyUtils.ts` applies
  `matchesEventFilters` and the `events_soonest` sort from
  `features/listing-events/utils/listingEvents.ts`; the API clients send the
  same filters through `eventSearchParams` (which works out "this weekend" in the
  visitor's own time zone).
- **One event model on screen.** `features/listing-events` turns a listing into
  `ListingEvent`s and shows them everywhere: `EventRibbon` (result cards, map
  popup), `markerEventTag` (Google and Leaflet pins: "Open Sat", "Auction Fri"),
  `EventFilterChips` (open house this week / this weekend / any, auctions / this
  week), `ListingEventBanner` (listing page: countdown, calendar file,
  directions or the auction link), `HomeEventsSection` (landing page, two
  `HomeEventRow`s: open houses from now to the end of this Sunday, and auctions in
  the next 60 days, soonest first; shimmering cards while loading, a row hides
  when it has none).
- **Near you.** `listing-events/nearby/NearbyEventDialog` (mounted once in
  `App.tsx`) tells a visitor about the nearest open house or auction coming up
  (next 30 days) within 40 km. Location: the browser's own position when the
  visitor already granted it to this site (`useVisitorLocation` locates
  quietly; the page never prompts), otherwise Cloudflare's IP estimate for the
  request from the Pages Function `GET /visitor-location`
  (`functions/_visitor-location.ts`: rounded to ~1 km, `private, no-store`,
  nothing logged or stored; in local dev it isn't there and the answer is
  "unknown"). An IP estimate is city-level, so the dialog then says "≈ 17 km".
  The privacy policy says so (`legal/components/PrivacyLocationSection`).
- **Directions.** The listing's event banner sends Google Maps to the in-person
  auction venue, else the home's street address with its city and country,
  else its pin — never the city alone (`directionsDestination` in
  `eventFormat.ts`).
  Either position is rounded to ~1 km (`roundPosition`) and goes to
  `GET /api/properties/events/nearby?lat&lng[&radiusKm≤50]`
  (`nearbyEventRules.ts` validates and keeps the circle, `nearbyEvents.ts`
  queries by `nextEventAt` and a lat/lng box; nothing is stored). It shows on
  the home and search pages only (not on a listing, not in forms), after the
  page settles and never over another dialog, once per event
  (`nearbyStore`, remembered per browser) and at most once per visit.
- **Dates.** Stored as UTC instants. Screens use the viewer's clock; emails and
  push use the listing's zone (`openHouseTime.ts`). Dates are always written
  dd/mm/yyyy (`src/shared/utils/dmyDate.ts`, with a short weekday in front), and
  typed that way too (`DmyDateField`), instead of the browser's date picker whose
  order follows the device's locale.
- **Typed dates and times are checked as they are typed.** `autoFormatDate`
  (`dmyDate.ts`) refuses a digit that can't make a real date — day 01–31, month
  01–12, no 31/04 or 30/02, years 1900–2099 — and `autoFormatTime`
  (`clockTime.ts`) does the same for hh:mm on a 24-hour clock (00:00–23:59; no
  minus, no AM/PM). `useDmyDateInput` / `useClockTimeInput`
  (`src/shared/components/forms`) wire that into any input and show the reason
  at once (`validateDmyDate` with the allowed range, `validateClockTime`, both in
  `validation.ts`, messages in `common:validation.*`). Use `DmyDateField` /
  `ClockTimeField` in feature forms and `ClockTimeInput` where a form has its
  own styling (listing form: check-in/out, viewing hours). Counts and prices are
  digits only (`digitsOnly`). The drafts and the server still check everything.
- **Listing clock times on the server.** `backend/src/utils/clockTime.ts`:
  `checkInTime`, `checkOutTime` and `visitAvailability.startTime/endTime` must be
  real times (end after start), `slotDurationMinutes` 10–240 and `days` 0–6
  (Mongoose validators → 400 with the field). `viewingSlots()` returns no slots
  for bad input — a 0-minute slot used to loop forever.
- **People who saved the home** (`Favorite`, alerts on, never the owner) are told
  about a new open house or auction and reminded the day before
  (`savedHomeEventAlerts.ts`, `listingEventReminderJob.ts`, every 15 minutes in
  `cron/index.ts`, which also moves `nextEventAt` on once an event has passed).
  RSVPs get their own reminders (`openHouseReminderJob.ts`). Each reminder is
  claimed with a flag before it is sent, so two runs never send it twice.
- **Privacy.** Visitors never see who else is coming; a guest cancels only their
  own sign-up (by its id); only http(s) auction links are rendered.
- **Auction links** get `https://` filled in when typed without it (`withHttps`,
  client and `backend/src/utils/withHttps.ts`); the home page's auction row shows
  each card's link under it.
- **Telling sellers.** `listing-events/announcement/EventsAnnouncementDialog`
  (mounted once in `App.tsx`) opens when a signed-in user with listings
  (`subscription.activeListingsCount` / `listingsCount`) opens the app, during
  one week from the first time they see it. It waits for any other dialog to
  close (`otherLayerOpen`). "Not now" / × / Esc close it for this visit;
  "Add one to a listing" and "Don't show this again" turn it off. The start date
  and the "off" choice are kept per browser (`announcementStore`, safe storage);
  a broken stored date counts as "never seen".

## Schedule Viewing Modal

3-step wizard:

```
Step 1: datetime
  ├── Date grid (next 21 days, filtered by seller's allowed days)
  └── Time pills (horizontal scroll, 12h AM/PM format, booked slots disabled)

Step 2: contact details
  └── Name*, Email*, Phone (optional)

Step 3: confirm
  └── Summary + Add to Calendar (.ics download)
```

Availability source priority:
1. `GET /viewings/availability/{propertyId}` (includes booked slots)
2. `property.visitAvailability` (local config, no booked-slot info)
3. Default: Mon–Fri, 09:00–18:00, 30-min slots

---

## Image Pipeline (Cloudflare R2)

Photos are stored in Cloudflare R2 and served from its CDN. Each upload is
resized once by sharp on our server into the sizes it needs (`w160…w1920.webp`,
`lqip.webp`, `original.jpg`) under a per-user / per-listing folder, and indexed
in MongoDB (`MediaAsset`). Nothing is resized on request. Full description —
layout, every upload case, setup, migration from Cloudinary and the
`media:check` script — in [docs/MEDIA_STORAGE.md](docs/MEDIA_STORAGE.md).

## Security

The rules, who is responsible for what and how to go live are in
[docs/security](docs/security/SECURITY_ARCHITECTURE.md). In short: the server decides and the website only helps; new code
takes its input through `shared/validation`, its rule from the module that owns the thing, its limit from
`infrastructure/rateLimiting/rules.ts`, files through `modules/uploads` and AI through `modules/ai`. The access token is
kept in memory, the refresh token in an httpOnly cookie, and changes carry a CSRF token.

---

## Loading budget (build and service worker)

- **`vendor` holds only what every page needs.** Libraries a few screens use
  get their own chunk in `vite.config.ts → manualChunks` (`spreadsheet`,
  `google-maps`, `gsap`, `avatars`); left to the catch-all they were in
  `vendor`, loaded before any page renders (835KB → 384KB). Add a rule for any
  new heavy library that is not used app-wide.
- **The service worker precaches the shell, not the site.** `workbox.globPatterns`
  covers js/css/html/fonts only, `globIgnores` leaves out language packs,
  dashboards, the HEIC converter and MapLibre, and files over 1MB are never
  precached. Everything else under `/assets/` is cached on first use
  (`app-assets`, CacheFirst — the names are content-hashed). First-visit
  precache went from ~33MB to ~6.6MB.
- **No multi-megabyte images in the shell.** The logo SVGs in `public/icons`
  embed ~1–2MB of bitmaps; pages use `logo-3d-256.webp` (10KB) and the favicon is
  `logo-3d-64.png`. `logo-3d.svg` stays only for the backend watermark.

