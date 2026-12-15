# ADR-0002: Page entries separate from the public API

- **Status:** Accepted (Phase 2 pilot, D11; applied to all features in Phase 3)

## Context
If `index.ts` re-exported page components, every importer of a feature's hooks or types would pull
the page code (and its libraries) into its own chunk, which defeats route-level code splitting.

## Decision
- Each lazily loaded page has a `<Page>.page.ts` file that re-exports only that page. A lazily
  loaded component that is not a page (a modal, a map layer) has a `<Component>.lazy.ts` file
  (added in P3-B2).
- The chunk keeps the component's name: `chunkFileNames` in `vite.config.ts` drops the
  `.page`/`.lazy` suffix, so file names and the PWA precache patterns are unchanged.
- The router and `routePreload` import page entries.
- `index.ts` exports hooks, API functions and types only, never pages or heavy libraries (MapLibre, Leaflet, Three, GSAP and the like).

## Consequences
- Chunks stay as they were.
- ESLint flags heavy-library imports in `index.ts`.
- `check:boundaries` accepts only `index.ts` and `*.page.ts` as entries into a feature.
