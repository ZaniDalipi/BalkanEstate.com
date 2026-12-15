# ADR-0006: Curated, side-effect-free feature indexes

- **Status:** Accepted (Phase 3, P3-B2)

## Context
Tier A routes every import between features through the feature's `index.ts`. Most existing
indexes were `export * from './components'` barrels. A barrel has two costs:

- **Bundles.** Rollup keeps any module with side effects that is reachable through an import,
  even if nothing from it is used. An eagerly loaded file importing one hook from a feature would
  pull every side-effectful module the barrel re-exports (and their libraries, such as Leaflet)
  into its chunk. Verified with a minimal Rollup build before choosing this design.
- **Tests and dev.** Without tree-shaking, importing one name evaluates every re-exported module.

## Decision
- **Curated index.** `index.ts` lists exactly the names other code uses (`export { a } from
  './…'`), generated from the import graph in P3-B2 and grown one export at a time afterwards.
  No `export *` and no code with side effects (ESLint rule on every `src/features/*/index.ts`).
- **Re-export from the module importers used.** Where a name was reachable through two paths, the
  index uses the outer one (a barrel that re-exports the other), so tests that mock either module
  keep working.
- **Side-effect free.** A small Vite plugin (`vite.config.ts`) marks every feature `index.ts`
  side-effect free. Rollup then traces re-exports to the original modules and drops the unused
  ones, so the production module graph is the same as with direct imports.
- **Lazy entries.** `*.page.ts` / `*.lazy.ts` for anything loaded with `import()` (ADR-0002).
- **Exempt importers:**
  - tests may import a feature's internals (unit tests of internal modules);
  - `functions/` (Cloudflare Pages) and `scripts/` (Node) run without Vite, need file paths and must
    not pull UI code into the edge bundle, so they import pure files directly.
- **Inside a feature** code imports files directly, never its own index.

## Consequences
- **Production build:** unchanged by the sweep. Main entry 204,798 → 204,791 bytes, the same
  preloaded chunks, total JS −1.3 kB; all 59 routes smoke-tested in a production preview with no
  page errors.
- **Tests:** a test that renders a component importing from another feature now loads that
  feature's whole index. Partial mocks had to be completed (the global Sentry mock, a shared
  `react-i18next` test helper and 9 test files' `react-i18next` mocks; harness only, no assertion
  changed), and the vitest import phase grew from about 56 s to 84 s (whole run 153 s, as before).
- **Upkeep:** a new cross-feature use needs one line in the index; a name no longer used should be
  removed (P3-B2 removed four).
