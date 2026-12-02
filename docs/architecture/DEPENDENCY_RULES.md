# Dependency Rules — BalkanEstateAI

> Phase 1 deliverable, updated in Phase 2 with what the pilot implemented. These rules apply to **new and migrated code** from Phase 2 onwards. Existing violations are listed in [DEPENDENCY_ANALYSIS.md](DEPENDENCY_ANALYSIS.md) and are removed batch by batch, not all at once.
> Until a checker exists (§5), reviewers enforce them in PRs.

## 1. Frontend layers

```mermaid
flowchart TB
  app[src/app<br/>shell · router · providers · uiStore]
  features[src/features/*]
  shared[src/shared]
  infra[src/infrastructure]
  app --> features
  app --> shared
  app --> infra
  features --> shared
  features --> infra
  features -->|only via index.ts| features
  shared --> infra
```

| From \ may import → | app | features/X (public `index.ts`) | features/X internals | shared | infrastructure |
|---|---|---|---|---|---|
| `src/app` | ✓ | ✓ | ✗ | ✓ | ✓ |
| `src/features/A` | ✗ (except `app/router/{paths,navigation}` and `app/store/uiStore`) | ✓ (B ≠ A, no cycle) | ✗ | ✓ | ✓ |
| `src/shared` | ✗ | ✗ | ✗ | ✓ | ✓ |
| `src/infrastructure` | ✗ | ✗ | ✗ | ✓ (types and utils only) | ✓ |

Rules:
1. **F1 — Public API.** A feature exposes what others may use through `features/<f>/index.ts` (hooks, API functions, types; **no pages**). Each routed or lazily loaded page has its own entry file `features/<f>/<Page>.page.ts` (`export { default } from './presentation/pages/<Page>'`). The router, `routePreload.ts` and other features import those, so each page keeps its own chunk. *(Phase 2: a `pages.ts` exporting several pages was rejected because a dynamic import of it bundles all of them together.)*
2. **F2 — No cycles between features.** If A imports B, B must not import A. Code both need moves to `shared` (when it's generic) or to one owner that exposes it.
3. **F3 — `shared` is domain-free.** If a file mentions a domain concept (subscription, residence, villa, agency, promotion), it does not belong in `shared`.
4. **F4 — One HTTP path.** Only `src/infrastructure/http` calls `fetch` for our API. Features call it through `features/<f>/api/*Api.ts`. Raw `fetch` is allowed only for third-party URLs, and those calls live in the feature's `api/` too.
5. **F5 — Server state lives in Query.** API data is never copied into Context, Zustand or `useState`, except as a form draft.
6. **F6 — Keys live with the feature.** `features/<f>/api/<f>Keys.ts` holds every key starting with that feature's root. No literal `queryKey` arrays. `src/shared/query/queryKeys.ts` only re-exports.
7. **F7 — URL is page state.** Page, ids, tabs and search filters live in the URL (`useParams`, search params). `navigate()` from `app/router/navigation`, never `window.history.pushState`.
8. **F8 — Pure logic in `utils/` or `domain/`.** Files there import no React, no `fetch`, and no `i18next` instance (pass `t` in).
9. **F9 — Types.** Cross-feature types live in `src/shared/types`. A type is defined exactly once, and enums are not redeclared.
10. **F10 — Imports.** Use `@/src/...` (current spelling) or relative paths within two levels. No `../../../`. No new imports from the legacy root folders (`components/`, `context/`, `services/`, `utils/`, `config/`, `constants*`, `types.ts`).

### Complex features with `domain/ data/ presentation/`
| From \ to | domain | data | presentation |
|---|---|---|---|
| domain | ✓ | ✗ | ✗ |
| data | ✓ | ✓ | ✗ |
| presentation | ✓ | ✓ | ✓ |

## 2. Backend layers

```mermaid
flowchart TB
  server[server.ts / app.ts<br/>composition]
  modules[modules/*<br/>routes → controller → service]
  shared[shared/<br/>http errors · validate · ids · db helpers]
  infra[infrastructure/<br/>mail · storage · ai · payments · geo · push · realtime]
  models[models/ - Mongoose]
  workers[workers/]
  mw[middleware/]
  server --> modules
  server --> workers
  server --> mw
  workers -->|module index.ts| modules
  modules --> shared
  modules --> infra
  modules --> models
  modules --> mw
  infra --> shared
  mw --> shared
  mw --> models
```

Rules:
1. **B1 — Routes are thin.** A route line holds path, middleware and handler, nothing else. No `await Model.` in route files.
2. **B2 — Controllers map HTTP.** They read `req`, call one service function, and shape `res`. Errors are handled by `handle(fn, fallbackMessage)` from `backend/src/shared/http` (implemented in Phase 2 instead of a bare `asyncHandler`): an `AppError` becomes its status and body, anything else a 500 with the endpoint's existing message. No model imports in **new or migrated** controllers.
3. **B3 — Services own rules and transactions.** A write that touches more than one document goes through `withOptionalTransaction`. Services don't import `express`.
4. **B4 — Modules talk through `index.ts`.** Module A may call module B's exported service functions. It may not import B's controller or routes, and should avoid importing B's models directly (call B's service instead) unless B exposes a read helper.
5. **B5 — Infrastructure is replaceable.** Email, storage, AI, payments, geo and push are called only through `infrastructure/<x>/index.ts`. No vendor SDK imports outside `infrastructure/`.
6. **B6 — Models stay low.** Models don't import services (`models/hooks/surroundingsWarmup.ts` is a known violation). Model names never change.
7. **B7 — Validation at the edge.** Every new or migrated route that takes a body or query gets a `validate(...)` chain (express-validator). Services validate invariants again.
8. **B8 — No unescaped user input in `$regex`.** Use `escapeRegex`. Never spread `req.body` into `create`/`update`; use explicit allowlists.
   Responses built from `.lean()` results must encode ids (`encodeId`/`encodeRefsOnJSON`), because the global `toJSON` obfuscation does not run on lean documents (audit S12).
9. **B9 — Jobs.** Scheduling lives only in `workers/`. A job body is a module service function. Workers start after the DB connects.
10. **B10 — Logging.** Use `utils/logger` named loggers, never `console.*`, and never log tokens or secrets.

## 3. Cross-boundary contracts
- **API contract.** For the paths a module serves, its URL, method, status codes and JSON shape are frozen during Phases 2–4. Consumers: the SPA, `functions/*.ts` and `scripts/prerender.mjs`. A contract test per migrated endpoint group is required (see the pilot).
- **Socket events.** Event names and payloads in `sockets/chatSocket.ts` and `sockets/propertySocket.ts` are frozen. The frontend gets one typed event map in `src/infrastructure/realtime`.
- **IDs.** `id` obfuscation (`utils/idObfuscation`, global `toJSON`) stays in place. The frontend never sees raw `_id`, except in the existing admin paths that already use `_id`.

## 4. Allowed exceptions (time-boxed)
- Legacy re-export shims at old paths (`types.ts`, `constants.ts`, moved components). Each shim has a `@deprecated` JSDoc and is removed once its importer count reaches 0.
- `features/admin` may import other features' public APIs widely; it is a composition feature. It must not import their internals.

## 5. Enforcement

**Implemented in Phase 2:** `scripts/check-boundaries.mjs` (`npm run check:boundaries`, no new dependency). For each **migrated** module listed in its `MODULES` config it checks:

| Check | Example it reports |
|---|---|
| Public API: outside code imports only `index.ts` or `*.page.ts` | `src/x.ts → '@/src/features/blog/data/articlesApi'` |
| Layer direction and allowed packages per layer | blog `domain` importing `react`; content `domain` importing `mongoose`; `application` importing `express` |
| Code outside the module, per layer | blog `data` may only use `src/shared/api` |
| Legacy root imports, with a listed exception and its reason | blog → `components/shared/UserAvatar` (allowed until Phase 3) |
| Import cycles inside the module | `domain/a.ts → domain/b.ts → domain/a.ts` |

It scans the whole repo (about 3,200 files), so legacy code is checked only for how it reaches into migrated modules. It was verified by planting four violations, all reported, then removing them. Add each newly migrated module to `MODULES`.

**Not yet:** it doesn't run in CI (CI changes are a Phase 3 decision, D7), and there is no ESLint. Adopting `eslint-plugin-boundaries` or `dependency-cruiser` remains a Phase 3 decision; the script's config maps directly onto either.

### Test locations
- Frontend: `src/features/<f>/tests/` (vitest includes `src/**`).
- Backend: `backend/src/modules/<m>/__tests__/`. The folder is named `__tests__` because that's what jest's `testMatch` (`**/__tests__/**/*.test.ts`) picks up. A `tests/` folder would silently never run, as `backend/src/tests` shows.
