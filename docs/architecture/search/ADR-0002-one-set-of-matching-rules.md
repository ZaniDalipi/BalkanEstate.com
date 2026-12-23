# ADR-0002: One set of matching rules for search and alerts

- **Status:** Accepted (Phase 6, 2026-12-23)

## Context
The search page, instant and digest alerts, the hourly recommendations email and the saved searches page each decided on
their own whether a listing matches. They disagreed: alerts ignored filters, and searches of an area were sent homes from
anywhere.

## Decision
- A saved search is turned into the query the search page would send (`listingQueryOf`), and `modules/properties` answers it.
  Nothing else decides what matches.
- An alert asks the database "which of these new listings does this search find?" instead of comparing fields in code.
- Saved filters carry `criteriaVersion`. Older ones are read by the same allowlist; stored searches are not migrated.
- The browser and the server compile separately, so each has its own translation from filters to a query. Both are tested
  against the same examples, `src/features/search/tests/savedSearchQueries.json`.

## Consequences
- A new filter needs the server's translation too, or alerts ignore it. The shared examples are where that shows.
- Matching costs one query per search and batch of new listings, at most eight at a time.
- Misspelt text finds only listings the page has already loaded; alerts need the words as written.
