# Backend Architecture

The backend (`backend/`) is a **modular monolith**: one Express process, one MongoDB, split into 24
modules by business area. This page is the map; each part has its own page.

| Question | Page |
|---|---|
| Which module owns what? | [BACKEND_MODULE_INVENTORY.md](BACKEND_MODULE_INVENTORY.md), [DOMAIN_BOUNDARIES.md](DOMAIN_BOUNDARIES.md) |
| How do I add or change something? | [BACKEND_MODULE_GUIDE.md](BACKEND_MODULE_GUIDE.md) |
| What may import what? | [DEPENDENCY_RULES.md](DEPENDENCY_RULES.md) §2 |
| How does the server start and stop? | [APPLICATION_COMPOSITION.md](APPLICATION_COMPOSITION.md) |
| Collections, models, ids, transactions | [DATABASE_ARCHITECTURE.md](DATABASE_ARCHITECTURE.md) |
| Who may call what | [AUTHORIZATION_ARCHITECTURE.md](AUTHORIZATION_ARCHITECTURE.md) |
| Which tests exist and how to run them | [TESTING_STRATEGY.md](TESTING_STRATEGY.md) |
| Why it is like this | [decisions/](decisions/README.md) (0007–0010 are about the backend) |
| What was done, what is left | [MIGRATION_PROGRESS.md](MIGRATION_PROGRESS.md) → Phase 4 |

## Folders

```
backend/src/
  server.ts            entry point: prepares the process, starts the server
  app/                 the composition root; the only place that knows every module
    bootstrap/         environment, database, external providers
    composition/       createApp, routes, middleware, jobs, workers, sockets
    server/            startServer, graceful shutdown
  modules/<m>/         24 business modules
    index.ts           what other modules may use: functions and types
    models.ts          collections other modules still read directly (tracked exception)
    module.ts          routers, jobs and start-up tasks, for app/ only
    domain/            rules and types: no Express, Mongoose, HTTP or SDK
    application/       what the module does: services, jobs
    infrastructure/    models/, queries, external providers
    presentation/      routes, controllers, sockets
    __tests__/
  infrastructure/      technical services every module shares: database, logging, cache,
                       realtime, jobs, storage, security, monitoring
  shared/              pure helpers and rules used by several modules: http errors,
                       listing attributes, place names, ids
  middleware/          auth, admin role, CSRF, rate limits, uploads, security headers
  config/              environment loading, limits, Swagger
  migrations/ scripts/ run by hand, never imported by the server
  tests/               four old suites that never ran (see TESTING_STRATEGY.md)
```

A module has only the folders it needs: `gamification` is two controllers and their routes,
`administration` owns no collection.

## A request, end to end

```mermaid
flowchart LR
  R[request] --> G[global middleware<br/>CORS · headers · parsers · sanitizers]
  G --> A[API middleware<br/>rate limit · CSRF · cache]
  A --> P[presentation<br/>router → controller]
  P --> S[application<br/>service]
  S --> D[domain<br/>rules]
  S --> I[infrastructure<br/>models · providers]
  S -. "index.ts" .-> O[other modules]
```

## Properties worth keeping
- **Modules form no cycle** and no two files of a module import each other. Checked in CI.
- **Building the app starts nothing.** `createApp()` opens no connection, schedule or port.
- **The contract is pinned.** Snapshots hold every endpoint with its middleware, every collection with
  its indexes and every schedule (`backend/src/app/__tests__/appContract.test.ts`).

## Where it is not finished
The modules own their files, routes, jobs and models, but the inside of many is still the old code in
a new place. 495 imports break a rule and are listed in `scripts/boundaries/backend-exceptions.json`:
331 read another module's collection directly and 153 are controllers that query models themselves.
The list can only shrink. See [MIGRATION_PROGRESS.md](MIGRATION_PROGRESS.md) → Phase 4 → Remaining debt.
