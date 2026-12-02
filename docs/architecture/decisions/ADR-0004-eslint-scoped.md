# ADR-0004: ESLint scoped to migrated code

- **Status:** Accepted (Phase 3, user decision "Add ESLint, scoped")

## Context
The repository had no frontend linter. Turning one on for all of `src/` would report thousands of
findings in legacy code and either block work or tempt rule weakening.

## Decision
- **Packages:** ESLint 9 (flat config, `eslint.config.mjs`) with `typescript-eslint`, `eslint-plugin-boundaries` and `eslint-import-resolver-typescript`. These are dev dependencies only, at exact versions.
- **Scope:** only the folders in `MIGRATED`. A feature is added when it reaches Tier A or B.
- **Rules:**
  - layer direction (domain → nothing above it; data → no presentation);
  - no deep imports into other features;
  - no new imports from legacy root folders;
  - no raw `fetch`;
  - no `any`;
  - domain stays free of React, TanStack, Zustand and heavy libraries.
- **Exemptions:** `src/infrastructure/api/**` is exempt from the `fetch` rule only, because it is the HTTP client the rule points to. Tests may use `fetch` mocks and loose fixture types.
- **`check:boundaries`:** the script stays. It also covers backend modules, cycles and the public-API rule for importers outside the lint scope.
- **CI:** both run in the `lint` job.

## Consequences
- Migrated code is held to the rules.
- Legacy code is untouched until it migrates.
- Rules are never relaxed to make a move pass. A finding is fixed, or the exemption is narrow and documented here.
