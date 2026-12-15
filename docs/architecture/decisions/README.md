# Architecture Decision Records

One file per decision: context, decision, consequences. A decision is changed by a new ADR that
supersedes the old one, not by editing it.

| ADR | Decision | Status |
|---|---|---|
| [0001](ADR-0001-two-tier-migration.md) | Two migration tiers: A (bounded) for all features, B (layered) by priority | Accepted |
| [0002](ADR-0002-page-entries.md) | Lazy pages have `<Page>.page.ts` entries (components: `<X>.lazy.ts`); `index.ts` exports no pages | Accepted |
| [0003](ADR-0003-no-rename-only-moves.md) | No folder renames that only change names | Accepted |
| [0004](ADR-0004-eslint-scoped.md) | ESLint scoped to migrated code, next to `check:boundaries` | Accepted |
| [0005](ADR-0005-infrastructure-folder.md) | `src/infrastructure/` for the HTTP client, monitoring, realtime and storage | Accepted |
| [0006](ADR-0006-curated-public-entries.md) | Curated, side-effect-free feature indexes; tests and functions/scripts exempt | Accepted |
