# ADR-0010: Move first, prove it is the same, then improve

- **Status:** Accepted (Phase 4)

## Context
About 148,000 lines had to change folder and 42 files were over 600 lines. Tests alone do not cover all
of it.

## Decision
- A commit either moves code or changes it.
- Each split was checked by compiling both versions and comparing every handler's code by hash, and by
  comparing the endpoint, model, schedule and Swagger lists.
- Changed behaviour gets its own commit with the reason: `createProperty` (tests written against the old
  code first) and the two security fixes.
- Files stay together when splitting would only scatter them (email texts, data tables, big schemas).

## Consequences
- History follows the files (`git log --follow`).
- Much code is in the right module but not in the right layer yet; the ratchet (ADR-0008) tracks it.
