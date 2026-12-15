# ADR-0005: `src/infrastructure/` for technical services

- **Status:** Accepted (Phase 3, B1)

## Context
Technical services were spread over `src/shared/api`, `src/lib`, `src/shared/utils`, `src/utils`,
`src/app/store` and the legacy `services/` folder.

The duplicates:
- two loggers;
- two socket clients;
- a second HTTP stack (`src/data`) without the refresh-on-401 and CSRF bootstrap of the shared client.

## Decision
- **`src/infrastructure/`** holds the code with outside effects:
  - `api/` (HTTP client, token and payload encryption);
  - `monitoring/` (logger, Sentry, console suppression);
  - `realtime/` (Socket.IO);
  - `storage/` (safe `localStorage`).
- **How the moves were done:** with `scripts/move-module.mjs`, which rewrites every importer, so no re-export shims are left.
- **Second HTTP stack:** `src/data` was deleted once its live consumers moved to feature `data/` modules on the shared client.
- **Socket clients:** merging the two is planned for B7, next to `listing-sources`.
- **`src/shared/`:** keeps UI and pure utilities with no outside effects.

## Consequences
- One HTTP client, one logger.
- Feature `data/` layers may import `src/infrastructure/api`; domain layers may not import any infrastructure (enforced by ESLint).
