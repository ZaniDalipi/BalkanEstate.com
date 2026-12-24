# Application Composition (backend)

`backend/src/app/` is the composition root: the only code that imports every module (through
`module.ts`) and decides what runs, in which order.

| File | Does |
|---|---|
| `server.ts` | Imports `bootstrap/prepareProcess` first (environment, process handlers), then starts the server |
| `composition/createApp.ts` | Builds the Express app: middleware, routes, error handlers. Starts nothing |
| `composition/composeModules.ts` | Connects modules that must not import each other |
| `composition/registerMiddleware.ts` | Global and `/api` middleware |
| `composition/registerRoutes.ts` | Which router is mounted where, with which rate limiter |
| `composition/registerFrontend.ts`, `registerErrorHandlers.ts` | The built site when present; upload and general errors |
| `composition/createRealtime.ts` | The one Socket.IO server: chat and listing updates |
| `composition/registerJobs.ts` | Every module's scheduled jobs |
| `composition/registerWorkers.ts` | Workers that start with the process |
| `bootstrap/connectDatabase.ts` | Connects, then runs start-up data checks in the background |
| `bootstrap/initializeProviders.ts` | Google Play, App Store and web push, when they have credentials |
| `server/startServer.ts`, `gracefulShutdown.ts` | Starting and stopping |

## Start
`createApp` → HTTP server → sockets → database (in the background) → providers → workers → signal
handlers → listen → jobs. The port opens without waiting for MongoDB, as before the refactor.

## Middleware order
It matters and is pinned by the contract snapshot.
1. CORS (first, so preflight requests always get headers), Sentry
2. HTTPS, request id, CSP nonce, security headers, parameter pollution, query and XSS sanitizers, logging
3. Body parsers, then `bodyOperatorSanitizer` (needs a parsed body), cookies, compression, response encryption
4. API docs, outside production
5. `/health`, sitemaps, share previews
6. `/api`: general rate limit → CSRF cookie → CSRF check → XSS → cache → routes
7. The built frontend, upload errors, error handler

Two routers depend on their position: the featured-agency router comes before `/api/agencies`, and
`/api/valuations/v2` before `/api/valuations`.

## Stop
On SIGTERM or SIGINT, once: cron tasks stop, idle connections close, sockets and the HTTP server close
after running requests finish, MongoDB disconnects, exit 0. After 9 seconds the process exits with 1.
Before Phase 4 the process was simply killed.

## In tests
```ts
import { createApp } from '../../../app/composition/createApp';
const app = createApp(); // the real middleware, routes and order; no connection, job or port
```
Mutations need `csrfHeaders` from `src/__tests__/setup.ts`, as in a browser.

## One instance
Jobs and workers run inside the web process, with no lock between processes. Run one instance.
