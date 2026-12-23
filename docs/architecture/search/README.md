# Search

How searching for homes works on Buy, Rent, Villas and in saved searches. Why it is so: [the audit and plan](PHASE_0_AUDIT.md),
[ADR-0001: nuqs](ADR-0001-nuqs.md), [ADR-0002: one set of matching rules](ADR-0002-one-set-of-matching-rules.md),
[query plans](PHASE_5_QUERY_PLANS.md).

## The path of a search

```
link  ?beds=5&area=42,18,43,19
  └── useSearchCriteria        reads and writes the link (nuqs)          src/features/search/presentation
        └── searchCriteria     what a parameter may contain               src/features/search/domain
              └── databaseSearch   what the database is asked             src/features/search/domain
                    └── GET /api/properties · /map-clusters
                          └── listingQuery       allowed parameters       backend/src/modules/properties/presentation
                                └── searchConditions   MongoDB conditions backend/src/modules/properties/domain

saved search ── listingQueryOf ──┘  the same question                     backend/src/modules/savedSearches
```

## Rules

- The link holds the only copy of the search, the drawn area included. Only text being typed and the phone's filter sheet
  are kept beside it.
- Choosing something adds a step Back undoes; refining typed text and moving the map replace the link.
- A filter at its page's default stays out of the link.
- A filter in a link that cannot be used is left out. When saving a search it is refused, with the reason.
- `src/features/search/domain` is pure: no React, no map library. A test checks it.
- Links with filters are `noindex`, with the plain page as canonical.
- What is not public (`domain/visibility.ts`) is shown to its seller and admins only, in lists and by id.

## Adding a filter

1. `Filters` and `initialFilters` in `src/shared/types/property.types.ts`.
2. `domain/searchCriteria.ts`: how the link says it.
3. `domain/databaseSearch.ts`: how the API is asked.
4. `listingQuery.ts` and `searchConditions.ts` in `backend/src/modules/properties`: allow it and apply it.
5. `domain/savedFilters.ts` and `domain/listingQueryOf.ts` in `backend/src/modules/savedSearches`: keep it and ask the same.
6. An example in `src/features/search/tests/savedSearchQueries.json`. The page and the alerts are both tested with it.
