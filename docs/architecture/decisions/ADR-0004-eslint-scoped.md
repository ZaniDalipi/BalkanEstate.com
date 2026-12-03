# ADR-0004: ESLint scoped to migrated code

- **Status:** Accepted (Phase 3, user decision "Add ESLint, scoped")

## Context
The repository had no frontend linter. Turning one on for all of `src/` would report thousands of
findings in legacy code and either block work or tempt rule weakening.

## Decision
- **Packages:** ESLint 9 (flat config, `eslint.config.mjs`) with `typescript-eslint`, `eslint-plugin-boundaries`, `eslint-import-resolver-typescript` and (P3-B2) `eslint-plugin-react-hooks`. These are dev dependencies only, at exact versions. The hooks plugin is registered everywhere so the code's existing `react-hooks/exhaustive-deps` disable comments resolve; its rules are on for `MIGRATED` code.
- **Scope:** two levels. Every feature (Tier A) gets the cross-feature entry rule, and every
  feature `index.ts` gets the re-exports-only rule. The folders in `MIGRATED` (Tier B) get the full
  rule set below. Test files are left out of the cross-feature rule (they may test internals).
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
