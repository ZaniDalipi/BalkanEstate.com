# Dependency Rules — BalkanEstateAI

> Phase 1 deliverable, updated in Phase 2 with what the pilot implemented. These rules apply to **new and migrated code** from Phase 2 onwards. Existing violations are listed in [DEPENDENCY_ANALYSIS.md](DEPENDENCY_ANALYSIS.md) and are removed batch by batch, not all at once.
> The backend part (§2) was rewritten in Phase 4 to match what is enforced now.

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

## 2. Backend

Enforced by `scripts/boundaries/backend.mjs` (part of `npm run check:boundaries`) and ESLint.

```mermaid
flowchart TB
  app[app/<br/>composition root]
  modules[modules/*]
  mw[middleware/]
  infra[infrastructure/]
  shared[shared/ · config/]
  app -->|module.ts| modules
  app --> mw
  modules -->|index.ts| modules
  modules -->|presentation only| mw
  modules --> infra
  mw --> infra
  infra --> shared
  mw --> shared
  modules --> shared
```

### Entries of a module
| File | Holds | Imported by |
|---|---|---|
| `index.ts` | functions and types for other modules | any module's `application`, `infrastructure`, `presentation` |
| `models.ts` | its collections | tracked exception; `app/`, tests and scripts freely |
| `module.ts` | routers, jobs, start-up tasks | `app/` and `administration` only |

### Layers inside a module
| From \ may import → | domain | infrastructure | application | presentation | middleware | other modules' `index.ts` | web packages |
|---|---|---|---|---|---|---|---|
| domain | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| infrastructure | ✓ | ✓ | ✗ | ✗ | ✗ | ✓ | ✗ |
| application | ✓ | ✓ | ✓ | ✗ | ✗ | ✓ | ✗ |
| presentation | ✓ | ✓, not `models/` | ✓ | ✓ | ✓ | ✓ | ✓ |

Every layer may import `contracts/`, `shared/` and `config/`; all but the domain may import `backend/src/infrastructure/`.
`backend/src/contracts/` itself imports only other contract files and no package (Phase 5, ADR-0011).
The domain may use `crypto`, `cheerio`, `domhandler` and `polygon-clipping`: they compute and call nobody.
Web packages are `express`, `multer`, `express-validator` and `express-rate-limit`.

### Rules
1. **B1 — Routes only route.** Path, middleware, handler.
2. **B2 — Controllers map HTTP.** Read `req`, call a service, shape `res`. New controllers use `handle` and `AppError` from `shared/http` and import no model.
3. **B3 — Modules talk through `index.ts`.** No cycle between modules, and none between a module's files. Inside a module, import the file, never the own index.
4. **B4 — Composition only in `app/`.** No module starts a job, opens a connection or mounts a router by itself.
5. **B5 — Shared code knows no module.** `shared/`, `config/`, `infrastructure/` and `middleware/` import none. Exceptions: `auth.ts` and `adminAuth.ts` read the user.
6. **B6 — Runtime code never imports `scripts/` or `migrations/`.**
7. **B7 — `import type` is free** from an entry of another module or any layer of the own one: it is gone after compiling.
8. **B8 — No unescaped input in `$regex`; no `req.body` spread into a query, `create` or `update`.**
9. **B9 — Lean results encode their ids** (`encodeId`, `encodeRefsOnJSON`).
10. **B10 — Log through `infrastructure/logging/logger`**, never tokens or secrets.

B1, B2 (the `handle` part) and B8–B10 are for reviewers; the script checks the others.

### Known exceptions
`scripts/boundaries/backend-exceptions.json` lists the 494 imports that broke a rule when the check was introduced.
The check fails on a new one **and** on one that is fixed but still listed, so the list only shrinks. After fixing some:

```bash
node scripts/check-boundaries.mjs --write-backend-exceptions
```

Review the diff: it may only remove lines, or move one with the code it belongs to.

| Kind | Count | Meaning |
|---|---|---|
| `foreign-models` | 331 | reads another module's collection; 143 of them `User`, 76 `properties`, 55 `agencies` |
| `presentation-models` | 153 | a controller queries models itself |
| `domain-uses-module` | 6 | a pure rule imports another module's pure rule |
| `layer`, `shared-uses-module` | 2, 2 | single cases |

## 3. Cross-boundary contracts
- **API shapes (Phase 5).** The shapes the API sends and accepts live once, in `backend/src/contracts/<domain>.ts`:
  types, `as const` value lists and id format patterns only. The backend imports them like `shared/`; the web app imports them only from
  a feature's (or `src/shared`'s) own file, which re-exports them under its old names; `functions/` import them
  relatively. The web app, `functions/` and `scripts/` may reach into `backend/src` only there and in
  `shared/media/mediaVariants.ts` (`check:boundaries`, rule 5). The frontend's pure-code list allows them in
  `domain/` and `data/` layers. See [ADR-0011](decisions/ADR-0011-contracts-in-backend-no-workspaces.md).
- **API contract.** For the paths a module serves, its URL, method, status codes and JSON shape are frozen during Phases 2–4. Consumers: the SPA, `functions/*.ts` and `scripts/prerender.mjs`. A contract test per migrated endpoint group is required (see the pilot).
- **Socket events.** Event names and payloads in `modules/messaging/presentation/chatSocket.ts` and `modules/properties/infrastructure/propertySocket.ts` are frozen. The frontend gets one typed event map in `src/infrastructure/realtime`.
- **IDs.** `id` obfuscation (`shared/utils/idObfuscation`, global `toJSON`) stays in place. The frontend never sees raw `_id`, except in the existing admin paths that already use `_id`.

## 4. Allowed exceptions (time-boxed)
- Legacy re-export shims at old paths (`types.ts`, `constants.ts`, moved components). Each shim has a `@deprecated` JSDoc and is removed once its importer count reaches 0.
- `features/admin` may import other features' public APIs widely; it is a composition feature. It must not import their internals.

## 5. Enforcement

**Implemented in Phase 2:** `scripts/check-boundaries.mjs` (`npm run check:boundaries`, no new dependency). For each **migrated** module listed in its `MODULES` config it checks:

| Check | Example it reports |
|---|---|
| Public API: outside code imports only `index.ts` or `*.page.ts` | `src/x.ts → '@/src/features/blog/data/articlesApi'` |
| Layer direction and allowed packages per layer | blog `domain` importing `react`; a backend `application` file importing `express` |
| Code outside the module, per layer | blog `data` may only use `src/shared/api` |
| Legacy root imports, with a listed exception and its reason | blog → `components/shared/UserAvatar` (allowed until Phase 3) |
| Import cycles inside the module | `domain/a.ts → domain/b.ts → domain/a.ts` |

It scans the whole repo (about 3,200 files), so legacy code is checked only for how it reaches into migrated modules. It was verified by planting four violations, all reported, then removing them. Add each newly migrated module to `MODULES`.

Both run in CI (`.github/workflows/ci.yml`) with `npm run lint`, which covers `src/` and the backend's composition root, shared folders and domain layers.

### Test locations
- Frontend: `src/features/<f>/tests/` (vitest includes `src/**`).
- Backend: `backend/src/modules/<m>/__tests__/`. The folder is named `__tests__` because that's what jest's `testMatch` (`**/__tests__/**/*.test.ts`) picks up. A `tests/` folder would silently never run, as `backend/src/tests` shows.
