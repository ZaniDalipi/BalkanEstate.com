# Search and filtering — Phase 0 audit and plan

Status: **awaiting approval**. Audited 2026-12-21 on `fix/search-filters-in-url`.
Nothing described under "Plan" is built, except the interim work listed at the end.

## 1. What exists today

Installed: React 18.3, React Router 7.18, TanStack Query 5.90, Zustand 5.0, Vite 6.4, Vitest 4.1;
Express 5.2, Mongoose 8.24, express-validator 7.3. **nuqs and Zod are not installed on either side.**
`FEATURE_MODULE_GUIDE.md` is not on `main` or here; it is on `refactor/modular-architecture`, together with
`DEPENDENCY_RULES.md`, the decision records and the lint rules that enforce them. This plan follows those
(section 5). They were read from commit `1ff6a6da`; that branch has not been merged into this one.

**That branch has already restructured these pages**: `search`, `rental`, `villas`, `saved`, `properties`, `agents`,
`agencies`, `business-directory`, `developments` and `map` are layered there, and the search page hook is split.
Its own notes record as *not done*: writing filters back to the URL, and moving `searchPageState` out of
`AppContext`. The table and findings below describe `main`; findings 4, 5 and 8 are partly or wholly solved there.

| Search | Where committed filters live | In the URL | Where filtering happens |
|---|---|---|---|
| Buy `/search` | `AppContext.searchPageState`, twice (`filters`, `activeFilters`) | read once: `q`, `city`, `country`, `propertyType`, map position | browser, over up to 3,000 listings |
| Rent `/rentals` | `useState` twice in `useRentalSearch` | read once: same names | browser, over up to 3,000 |
| Villas `/villas` | `useState` twice in `useVillaSearch` | read once: `destination`, map position | browser, over up to 3,000 |
| Residence units | `useExplorerUrlState` (state, mirrored to the URL) | yes, both ways | browser |
| Agents `/agents` | `useState` in `AgentsPage` | no | browser, over the first 100 |
| Agencies | `search` / place parameters on the API | not audited in the UI | server |
| Business directory | `useState`; the tab is in the path | no | server, paged |

`src/app/store/filterStore.ts` (Zustand, persisted) is documented as the filter store but **nothing imports it**.

## 2. Findings

### Critical

1. **Saved-search alerts do not match most searches.** `propertyMatchesFilters`
   (`backend/src/jobs/propertyAlertsJob.ts:102`) treats only `'all'` as "every country", while the app
   saves `'any'`; and it compares the saved key (`albania`) with the listing's name (`Albania`).
   Checked by running it: `'any'` → no match, `'albania'` → no match, `'Albania'` → match.
2. **Matches past the first 3,000 listings are never found** on Buy, Rent and Villas, whatever the filters.
3. **The main listing query could not use its text indexes.** It compares with a case-insensitive
   collation; the indexes had none. MongoDB only uses an index for string comparison when collations match.

### Important

4. Three copies of the same page logic: `useSearchPage` (1,067 lines), `useVillaSearch` (725), `useRentalSearch` (670).
5. Two `getProperties` (`services/apiService.ts`, default 3,000; `features/properties/api`, default 1,000), two
   `Filters` types (`types.ts` declares `hasTerrace` and `hasBasement` twice, a compile error) and two `propertyKeys`.
6. The search rules are written three times: browser `filterProperties`, the API, and the alerts job. They differ.
7. Every listing change sent over the socket reloads the whole list on Buy.
8. Rent, Villas and Agents fetch by hand in effects, so requests are neither cancelled nor shared. `getProperties`
   does not pass TanStack Query's `AbortSignal`.
9. `limit` on `GET /api/properties` has no maximum. Agents' `limit` has none either.
10. Agents, agencies and businesses search with unanchored, case-insensitive regular expressions, which cannot
    use an index. Agents then filter each page again in memory, so totals and pages can be wrong.
11. The property collection has 63 of MongoDB's maximum 64 indexes. New ones must replace old ones.
12. URL names differ between pages: text is `q`, `city` or `destination`; `beds` is a minimum on Buy but a list
    of exact values for residence units.

### Already sound

- SEO: `/search` with any parameters is `noindex` with canonical `/search`; the curated pages
  `/property-for-sale/{country}/{city}` exist, are prerendered for crawlers and are indexed only when they have content.
- Language change keeps the query string (`changeLanguage`).
- The map reports its bounds when a move ends, not on every frame.

## 3. Measurements

200,000 synthetic listings, MongoDB 7.0.24 in memory, sorted newest first, limit 1,020.
"After" adds the two indexes in the interim work.

| Search | Listings read before | after |
|---|---|---|
| No filters | 200,000 | 7,665 |
| `beds=5` | 200,000 | 2,980 |
| Albania, `beds=5` | 200,000 | 1,343 |
| Villas, €100–200k | 22,090 | 1,217 |
| One city on the map | 7,694 | 362 |
| Narrow (area, beds, price) | 4,470 | 4,442 |

The two runs used separately generated data, and the "after" run kept fewer unrelated indexes. Real data will differ:
repeat with `explain()` on a production copy before relying on the numbers.

## 4. Decisions proposed

| # | Decision | Why |
|---|---|---|
| 1 | **The URL is the only copy of committed filters.** `filters`/`activeFilters` leave `AppContext`; the unused `filterStore` is deleted. Text being typed and the mobile sheet keep a local draft. | Findings 4 and 6 |
| 2 | **nuqs 2.10**, adapter `nuqs/adapters/react-router/v7`, mounted once inside the router's root layout. | Peer range covers React 18.2+ and React Router 7. It patches the History API, so existing `replaceQueryString` calls stay in step. About 7 KB gzipped for its main file |
| 3 | **Requests are debounced on the criteria, not on the URL.** | nuqs documents that its URL throttling does not limit client-side fetching |
| 4 | **Keep the public names** `q`, `country`, `propertyType`, `beds`, `minPrice`…, not `minBedrooms` or `type`. `city` and `destination` are still read, and rewritten to `q`. | Existing links and the API already use them |
| 5 | **Keep `/search`, `/rentals`, `/villas` for filtering.** Landing pages stay filter-free and link into them. | Landing pages are the indexed set; filters on them would create endless near-duplicates |
| 6 | **No Zod: `express-validator` on the backend, nuqs parsers in the browser.** This departs from the brief. | Rule B7 names `express-validator`, which is already installed and used |
| 7 | **Push** a history entry for a chosen filter, search or sort; **replace** for map moves, sliders and clean-up. | Back should undo a choice, not a pan |
| 8 | **Map position as `lat`, `lng`, `zoom`**, rounded; the API keeps named edges. *Changed in Phase 3 from `bbox`.* | Links with these names already exist, and a centre and zoom reopen the same place on any screen size, which a box does not |
| 9 | **REST GET, MongoDB, no new search engine.** | The measurements do not call for one |
| 10 | **One set of matching rules on the server**, used by results and by alerts. | Findings 1 and 6 |

## 5. Boundaries

```mermaid
flowchart LR
  router[app/router + NuqsAdapter] --> pages[search · rental · villas]
  pages --> url[feature searchParams: parsers + serializer]
  pages --> query[feature queries: keys + queryOptions]
  url --> criteria[feature criteria: pure types and rules]
  query --> criteria
  query --> http[shared/api/httpClient]
  url --> sharedurl[shared/search/url]
  query --> sharedgeo[shared/geo]
  http --> validate[Express: express-validator]
  validate --> usecase[property search service]
  usecase --> builder[searchConditions]
  alerts[alerts job] --> builder
  builder --> mongo[(MongoDB)]
```

Rules taken from `refactor/modular-architecture`:

| Rule | What it means for search |
|---|---|
| Layers `domain / data / presentation / tests`, only where needed | Criteria and URL rules in `domain/`, requests and `<feature>Keys.ts` in `data/`, nuqs and query hooks in `presentation/hooks/` |
| F1, F2: other features only through `index.ts`, `*.page.ts`, `*.lazy.ts`; no cycles | Rent and Villas use search code through the search index |
| F3: `shared` is domain-free | Only generic parsers (ranges, lists, map box) go in `shared`; property filters never do |
| F4: one HTTP path; F5: server data only in Query | No raw `fetch`, no copies in Context or state |
| F7: search filters live in the URL | Same as decision 1. The guide's older note, "filters in `useState`", gives way to it |
| Domain is pure | nuqs parsers import React code, so they stay out of `domain/` |
| Backend `modules/<m>/{domain,application,infrastructure,presentation}`; only the repository touches models | Search becomes `modules/properties`, with the condition builder internal to it |
| B2, B7: `handle` + `AppError`; a `validate(...)` chain on every route | Limits, sort names and ranges are checked at the route |
| Contracts frozen; characterization tests first | Existing API parameters and responses stay; tests are written on the old code before each move |
| `npm run check:boundaries` and `npm run lint` | Run in every phase |

The target architecture there says "no new runtime dependency"; [ADR-0001](ADR-0001-nuqs.md) records the exception.

## 6. Plan

| Phase | Work | Done when |
|---|---|---|
| 1 Foundation | nuqs and adapter, shared parsers, normalised criteria, test helper, import rules | Round-trip and key-stability tests pass |
| 2 Buy | URL-owned filters, one query, cancellation, no 3,000 load, `useSearchPage` split | Link, reload, Back, language and mobile sheet pass end to end |
| 3 Map | `lat`, `lng`, `zoom` (was `bbox`, see decision 8), results per area, server clusters when zoomed out | No request during a drag; dense areas show true counts |
| 4 Rent, Villas, residences, agents, agencies, businesses | One at a time, each its own change | Same checks per page |
| 5 Backend | `express-validator` chains, limit caps, search service out of the controller, anchored or text search for directories | `explain()` recorded for each representative search |
| 6 Saved searches, SEO | Versioned criteria, shared matching with alerts, restore to a URL | An alert and a search return the same listings |
| 7 Clean-up | Remove duplicate state, functions and types; docs and decision records | Type check, tests and build pass |

### Progress

- **Finding 1 (alerts): fixed.** Country is compared through `backend/src/modules/properties`. Seller type, 360° tour
  and orientation, which alerts ignored, now count too. The filters alerts still ignored then were added in Phase 6.
- **Phase 1: done.** nuqs and its adapter; `domain/searchCriteria` and `domain/databaseSearch`; `useSearchCriteria`;
  request keys that ignore filters the page applies itself; a test that keeps `domain/` pure.
  Shared parsers wait for a second page that needs them (Phase 4).
- **Phase 2 (Buy): done.** The URL holds the only copy of the filters: `filters`/`activeFilters` left `AppContext`, and
  `useSearchUrlSync` and `filterStore` are gone. Only the text being typed and the phone sheet keep a draft. A bare
  `/search` brings back the last search (`data/lastSearch`, memory only); Back never does. Other pages open Buy with
  `openSearch(...)`, which puts their filters in the link.
  One query path (`useSearchListings`): the map view (500), what the typed text names anywhere (200), and listings
  elsewhere when the view holds few (200). Replaced requests are cancelled. Amenities and yes/no features are matched by
  the database. `useSearchPage` went from about 1,070 lines to 130, with one hook per job.
  Similar homes, an agent's other listings and the account page's suggestions relied on Buy having loaded everything;
  they now ask for their own few (`useRelatedListings`).

- **Phase 3 (Buy's map): done.** `GET /api/properties/map-clusters` counts the matches per 64-pixel square, with the
  same conditions as the list (`buildSearchFilter`, one place for both). When a view, or a typed text, may match more
  than was loaded (500; 200 by name), the map draws those counts, plus a pin for lone and promoted homes, instead of
  loading up to 3,000 listings. The list header shows the true number; the end of the list says how many are listed.
  From zoom 16 the map draws every home itself, so homes on one spot can be opened. Not counted by the server: sold
  homes, `"quoted"` words and `-excluded` words; these load as before.
  The area is asked for 250 ms after the map stops. Its position goes in the link once the map has moved, replacing
  the history entry, and never when it is centred within 1 km of the visitor's own location.
  Measured with 40,000 generated listings: whole region about 0.2 s and 8.5 KB, one city about 0.02 s.

- **Phase 4, Rent: done.** `/rentals` is put together from the buy page's hooks (`search.page.ts`), so it gets the
  same link, Back, queries, map counts and position in the link, and no longer loads 3,000 rentals up front. Each page
  has its own defaults (`RENT_DEFAULTS`: rent, let homes included); a filter at its page's default stays out of the link.
  An AI search handed over from Buy is now in the link too, so it survives a reload (`rentHandoff` is gone).
  The API takes `saleStatus=available|closed|all`, in the list and in the counts, so sold and let homes are asked for
  by area like any other; Buy uses it too instead of loading every sold home. With `closed` or `all` the list is in the
  chosen order rather than sold first, or homes already let would fill the answer.
  Fixed on the way: the rent panel's price and size sorting did nothing, its country choice did not show the link's
  country, and words such as "in" were required in a listing's text by the database.

- **Phase 4, Villas: done.** Rent and Villas now share one hook, `useListingsPage`; each page keeps only what is its
  own. What a page is about is fixed by its defaults: `listingType` and `propertyType` are in the link only where the
  default is `any`, so `/villas?listingType=sale` works and `/villas?propertyType=house` still shows luxury villas.
  `?destination=` links are read and become `q`. A typed development ("Rolling Hills") is looked up among the villas in
  the database before the geocoder. The page's headline count is its own small query. `useClosedProperties` and
  `mapList` are gone.

- **Phase 4, Residences: done.** The units' filters were already in the link, and Back steps through building and floor
  by design (`useExplorerUrlState`), so that stays. The grid's building picker is now in the link too (`?block=`), and
  `/developments` lists every residence, 24 at a time, where it used to stop at 40 without saying so.

- **Phase 4, Agents: done.** The page loaded the 100 best-scored agents and filtered those in the browser, so anyone past
  them could not be found. `GET /api/agents` now filters, searches (names and towns are on the user account) and sorts in
  the database (`backend/src/modules/directory`), and the page keeps its search in the link: `q`, `in`, `specialization`,
  `minRating`, `minExperience`, `price`, `licensed`, `sort`. Nine at a time, with "Show more". Place names match in every
  language of the site (`placeSpellings`), and letters without their marks match too ("Nis" finds "Niš").
- **Phase 4, Agencies: done.** `q`, `show` (`featured`, `mine`) and `sort` are in the link. The order used to be applied to
  the first 50 agencies; with `sort` the API now ranks all of them by live listing counts and returns figures for the
  whole result. Requests without `sort` are answered as before.
- **Phase 4, Businesses: done.** `q`, `category`, `page` and `view` are in the link (the tab already was the path). The
  search also looks at the location, as its placeholder promised, and the hero counts everything found, not one page.
- The three share `src/shared/hooks/useSearchBox.ts`: typing is searched after a 400 ms pause; the first search is a step
  Back undoes, refining it replaces the link.

- **Phase 5 (backend): done.** `GET /api/properties` and `/map-clusters` pass through `listingQuery`, an
  `express-validator` chain with every parameter the search knows; nothing else reaches it. A filter that cannot be used is
  left out rather than refused, so old and hand-edited links still open. `limit` stops at 1,000 (what an agent's profile
  asks for). The list moved out of `propertyController` into `modules/properties` (`listListings`).
  Fixed on the way: `status=draft` and `status=pending` gave anyone the unpublished listings, and `/feature-matches` their
  ids; now they find nothing. `page=0`, an unknown seller and a huge `maxDaysListed` gave a 500. The total ignored
  the case-insensitive comparison the list uses. The `cursor` parameters are gone: the cursor in our answers never held
  an id, so following it always failed. Which indexes are used is recorded in [PHASE_5_QUERY_PLANS.md](PHASE_5_QUERY_PLANS.md).

- **Phase 6 (saved searches, SEO): done.** Alerts, the hourly email and the saved searches page have no matching rules of
  their own any more. `backend/src/modules/savedSearches` turns a saved search into the question the search page would ask,
  and `modules/properties` answers it. `src/features/search/tests/savedSearchQueries.json` holds examples that a frontend
  and a backend test both check, so the two sides cannot drift apart unnoticed.
  Saved filters are versioned (`criteriaVersion: 2`) and checked: one that cannot be used is refused with the reason.
  Older searches are read by the same rules, leaving out what cannot be used; nothing is migrated.
  The drawn area is part of the search, so the link holds it: `area=south,west,north,east`. Back, reload and a shared link
  bring it back. "Open this search" restores a saved search on the page it was made on.
  The saved searches page gets counts (`GET /api/saved-searches/counts`) and listings (`/:id/listings`) from the server
  instead of filtering up to 1,000 listings in the browser. "New" means listed since the search was last opened.
  Filtered views of agents, agencies and businesses are `noindex` with a clean canonical, as Buy, Rent and Villas were.
  Fixed on the way: saved areas are stored with `&quot;`, which alerts could not read, so they were sent for homes
  everywhere; listings already seen on the page were still sent, as ids were compared in two forms; saving with only, say,
  "pool" chosen saved the map view without it.
  Known limits: a misspelt place finds listings the page has loaded, but alerts need the words as written; a sentence saved
  before this phase ("3 bed villa") is searched as words, not read as filters; an open house planned after a listing was
  published sends no alert.

- **Phase 7 (clean-up): done.** Saved searches have one set of API functions (`src/features/saved/api`) and `Filters`,
  `initialFilters`, `SavedSearch` and `SearchPageState` one definition (`src/shared/types`; `types.ts` passes them on).
  Unused copies are gone: the `useSavedSearches` hooks, and the saved searches of `src/data` and `src/domain`, which called
  addresses the API never had. How search works now is described in [README.md](README.md).
  Fixed on the way: a draft, a listing awaiting review or an unapproved luxury villa could be read by anyone with its id,
  its price history and share preview included. They now answer "not found" to all but the seller and admins.
  Left alone, as it reaches far beyond search: `services/apiService.ts` and `features/properties/api` each still turn an
  API listing into a `Property`, with different fields.

**Where it is built.** On `fix/search-filters-in-url`, from `main`, by the project owner's decision. Only the rules of
`refactor/modular-architecture` are followed; that branch is not merged. Expect conflicts in the search, rental and
villas folders when the two meet.

## 7. Risks

- **Text search.** The browser forgives typos and spellings (`Becici`/`Bečići`); MongoDB's text index does not.
  Moving it needs folded text stored on each listing, with a backfill. Since Phase 2 the index finds exact words
  anywhere; a misspelt one is still only matched among the listings loaded for the map view.
- **Alerts will start sending** once the fix for finding 1 is deployed. Expect a rise in email volume.
- **Indexes.** Creating and dropping them on production is a manual step (`POST /api/admin/sync-property-schema`
  runs `syncIndexes`, which also **drops** any index not in the code). Check the list first.
- **Long lists.** A crowded view lists its first 500 matches and says so; the map shows all of them as counts. Listing
  further needs pages from the database.
- **Rollback.** Each phase is a separate change; old parameter names keep working, so reverting does not break links.

## 8. Interim work already on this branch

Built before this plan was requested. It fixes the reported problem on Buy and is replaced in phases 1–2 where noted.

- `src/features/search/{domain,presentation}`: filters written to and read from the URL. *The mirroring
  hook was replaced in Phase 2.*
- `backend/src/modules/properties/domain/searchConditions.ts`: filters and map area applied by the database. *Kept.*
- Two search indexes, replacing the single-field `lat` and `lng` ones. *Kept.*
- The first load of 3,000 listings, and the request with default filters before a link's filters apply: *gone since Phase 2.*

## 9. Sources

- nuqs, read from its repository (the site was not reachable): [adapters](https://nuqs.dev/docs/adapters),
  [options](https://nuqs.dev/docs/options), [testing](https://nuqs.dev/docs/testing), [SEO](https://nuqs.dev/docs/seo);
  adapter behaviour checked in the 2.10.3 package source.
- To read before the phase that uses them: [React Router](https://reactrouter.com/),
  [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview), [Zod](https://zod.dev/),
  [MongoDB collation](https://www.mongodb.com/docs/manual/reference/collation/) and
  [ESR guideline](https://www.mongodb.com/docs/manual/tutorial/equality-sort-range-guideline/).
