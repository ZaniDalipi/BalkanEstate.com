# ADR-0007: Three entries per backend module

- **Status:** Accepted (Phase 4)

## Context
One `index.ts` per module, as in the frontend, made cycles: importing one helper from `billing` also loaded
its routers, whose controllers import `agencies`, which imports `billing`. Reading another module's models is
also very common (331 imports) and could not be removed in one phase.

## Decision
- `index.ts`: functions and types for other modules.
- `models.ts`: the module's collections. Allowed for composition, tests and scripts; anywhere else a
  tracked exception.
- `module.ts`: routers, jobs and start-up tasks. Only `app/` and the admin route table import it.

## Consequences
- The graph over `index.ts` has no cycle, although modules still read each other's data.
- Shared data access is visible and countable instead of hidden in deep imports.
- `administration` depends on twelve modules and nothing depends on it.
