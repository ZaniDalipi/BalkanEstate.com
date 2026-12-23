# ADR-0001: nuqs for search parameters

- **Status:** Accepted (Phase 1, 2026-12-21)

## Context
The search filters must live in the URL only. Today they are kept in `AppContext` and mirrored into the
address bar. The target architecture on `refactor/modular-architecture` asks for no new runtime dependency.

## Decision
- Add `nuqs` 2.10.3 (exact version). `NuqsAdapter` wraps the app shell in `src/app/router/routes.tsx`.
- What a parameter may contain is decided in `src/features/search/domain/searchCriteria.ts`, which is pure.
  nuqs parsers (`presentation/searchParsers.ts`) only call those rules.
- Pages use `useSearchCriteria()`, not nuqs directly. A choice pushes a history entry; continuous changes replace it.
- No Zod: the backend validates with `express-validator`, which it already uses.

## Why not React Router's `useSearchParams`
Each write is a navigation, so every page under the router renders again, and several writes in one tick
overwrite each other. nuqs batches writes and updates only the components that read the parameter.

## Consequences
- About 7 KB gzipped more, by the package's own figures.
- `replaceQueryString` keeps working, and nuqs sees what it writes (covered by a test).
