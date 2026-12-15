# ADR-0001: Two migration tiers

- **Status:** Accepted (Phase 3, 2026-12-02)

## Context
The frontend has 46 features (about 1,780 files, 222k lines). A full layered refactor of each one
in a single pass is neither safe nor needed: most of the value is in fixing the boundaries between
features, and the layer split matters most for features with server state and business rules.

## Decision
- **Tier A (all features):**
  - a public `index.ts` and `<Page>.page.ts` entries;
  - every outside import goes through them;
  - the feature is listed in `check:boundaries` and ESLint;
  - dead files are deleted;
  - legacy files the feature owns move into it.
- **Tier B (prioritised features):**
  - characterization tests first;
  - `domain/`, `data/` (shared HTTP client and `<f>Keys.ts`) and `presentation/`;
  - no raw `fetch`;
  - duplicated `AppContext` state removed.
  - Empty layers are not created.

## Consequences
Every feature gets enforceable boundaries early. Tier B work can stop at any batch boundary without
leaving a feature half-moved. [FEATURE_INVENTORY.md](../FEATURE_INVENTORY.md) records each feature's tier.
