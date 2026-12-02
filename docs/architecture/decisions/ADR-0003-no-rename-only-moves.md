# ADR-0003: No rename-only moves

- **Status:** Accepted (Phase 3, 2026-12-02)

## Context
Some feature names don't match the product vocabulary (`developments` for residences, `promo` for
ad slots, `seller` for the listing editor). Renaming them would touch hundreds of imports, tests and
chunk names without changing any behaviour. URLs don't depend on folder names.

## Decision
Folders are not renamed for naming alone. Features are merged only where real duplication exists:

- `conversations` into `messaging`
- `view-stats` into `analytics`
- `achievements` into `hints`
- `pricing`, `subscription` and `payments` into `billing`

## Consequences
Less churn and smaller diffs to review. The naming mismatch is documented in the feature inventory instead.
