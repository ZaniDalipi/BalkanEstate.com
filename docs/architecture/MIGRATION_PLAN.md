# Migration Plan — BalkanEstateAI

> Phase 1 deliverable. **Incremental, one batch per PR, no URL, API, schema or event changes.**
> Order of priority: architectural value (security, correctness, duplication) first, then folder organization.
> Progress is tracked in [MIGRATION_PROGRESS.md](MIGRATION_PROGRESS.md). File-level destinations are in [FILE_MIGRATION_MAP.md](FILE_MIGRATION_MAP.md).

## Overview

```mermaid
flowchart LR
  P1[Phase 1<br/>Audit & plan] --> H[Phase 1.5<br/>Security hotfixes<br/>proposed]
  H --> P2[Phase 2<br/>Pilot: Blog & News<br/>+ quality gates]
  P2 --> P3[Phase 3<br/>Frontend modularization]
  P2 --> P4[Phase 4<br/>Backend modularization]
  P3 --> P5[Phase 5<br/>Shared contracts & monorepo decision]
  P4 --> P5
  P5 --> P6[Phase 6<br/>Final validation & cleanup]
```

Phases 3 and 4 can run in parallel once the pilot is merged. Each batch touches only one side unless it says otherwise.

## Batch rules (every phase)
1. A batch is at most ~40 files of moves **or** one logic change, never both. Moves use `git mv` and keep a shim at the old path.
2. Each batch must pass:
   - frontend scoped type-check, with errors not above the baseline (65, then lower)
   - `vitest run` with no new failures
   - backend `tsc` and `jest`
   - `npm run build`, with the prerender diff empty for pages the batch didn't intend to change
   - the affected Playwright specs
3. Each batch updates `MIGRATION_PROGRESS.md`: shims added or removed, baseline numbers.
4. Rollback = revert the PR. No batch contains data migrations.

---

## Phase 1 — Repository audit & architecture plan ✅ (this delivery)
- **Objectives:** understand the architecture, find the domains, gather evidence, take a baseline, design the target, identify risks, pick the pilot, write the plan.
- **Scope:** documentation only, under `docs/architecture/`.
- **Acceptance / DoD:** the 11 documents exist, the baseline is recorded, the decisions are listed for approval, and `git status` shows only `docs/` changes.

## Phase 1.5 — Security hotfix batch (proposed)
Not part of the six phases. It needs separate approval. These are small, behaviour-correcting fixes, each with a test through the real middleware order.

| Fix | Files | Test |
|---|---|---|
| ✅ *Done in Phase 4.* Run `mongoSanitization` after the body parser (or re-apply it after `express.json`) | `backend/src/server.ts`, `middleware/security.ts` | supertest: `POST` with `{ "email": { "$gt": "" } }` reaches the controller sanitized |
| ✅ *Done in Phase 4.* Admin-or-owner checks on agent-request read and update | `routes/agentRequestRoutes.ts`, `controllers/agentRequestController.ts` | Non-admin gets 403 on `GET /api/agent-requests`, `/stats`, `PATCH /:id/status` |
| `activate-test-pro` only when `NODE_ENV==='development'` (allowlist, not denylist) | `controllers/subscriptionController.ts` | 403 when `NODE_ENV=staging` |
| Exempt `/payments/paysera/webhook` from CSRF (signature verified in the handler) | `middleware/csrf.ts` | `POST` without the cookie reaches the handler; still 403 for other `/payments/*` |
| `escapeRegex` in public `$regex` queries | `inquiryController.ts:264`, `agentRequestController.ts:107` (+ the others listed in the audit) | Input `.*` matches literally |

- **Risk:** Low–Medium (behaviour changes only for invalid or abusive requests). Paysera needs a sandbox check.
- **Rollback:** revert per fix.

---

## Phase 2 — Pilot feature implementation
- **Objectives:**
  1. Put quality gates in place so later phases are safe.
  2. Migrate Blog & News end to end, so it becomes the reference implementation.
- **Scope:** see [PILOT_FEATURE_PROPOSAL.md](PILOT_FEATURE_PROPOSAL.md).
- **Batches:**
  1. **Gates** (frontend + CI config).
     - `tsconfig.json` gets an `exclude` for `backend`, `functions` and `dist`, or a new `tsconfig.app.json`. Functions get their own config.
     - Add a `type-check` script.
     - Fix the 2 failing vitest files (test setup only).
     - Fix jest `testMatch` for `backend/src/tests` (or move the 4 files).
     - CI: add vitest + jest jobs and the mongod binary cache. The deploy gate is optional and needs approval.
     - Import-boundary script `scripts/check-boundaries.mjs` (no new dependency).
     - Test-harness fixes found in the baseline: H1 (per-file DB cleanup instead of the global `afterEach` in `backend/src/__tests__/setup.ts`), H2 (register all models in the test setup), the mongoose double-connect in the payment suites, the sharp mock; rewrite or retire the stale billing suites (`renewalBugTest`, `src/tests/*`, `payment-services` provider routing, cookie-flow body token).
     - A CI step that bundles `functions/` without deploying (`wrangler pages functions build`), so moved files that the edge imports fail in CI rather than at deploy.
     - E2E: seeded fixture (`seedProducts`, `seedAgencies`, `seedMockProperties`, `seedDevelopments` against the in-memory DB; align `MONGO_URI`/`MONGODB_URI`); make agency cards real links so `agency-detail.spec.ts` runs; fix the 2 `localStorage`-before-navigation tests and the desktop auth selectors.
  2. **Backend shared/http:** `AppError` family, `asyncHandler`, `errorMiddleware` (same response shapes), `validate` (express-validator). Unit tests.
  3. **Backend `modules/content`:** move the public article and news routes, then the admin article and news handlers out of `adminRoutes.ts`. Contract tests written **before** the move and run after.
  4. **Frontend `features/blog`:** `api/` with `httpClient`, the key factory, a public `index.ts`; home news and admin managers use the public API. Component tests.
  5. **Template write-up:** update `TARGET_ARCHITECTURE.md` with the final pilot layout.
- **Affected files:** about 25 (list in the pilot proposal) plus config: `tsconfig.json`, `package.json` scripts, `backend/jest.config.js`, `.github/workflows/ci.yml`.
- **Dependencies:** Phase 1 approval; Phase 1.5 recommended.
- **Risks:** SEO for `/blog` (prerender + `functions` contract); CI changes.
- **Acceptance criteria:** pilot §5, plus a green CI with tests.
- **Testing:** contract tests (supertest), component tests, prerender diff, `e2e/navigation.spec.ts`.
- **Rollback:** revert each batch PR.
- **DoD:** pilot merged, the template is documented, gates are active in CI, and the baseline numbers are updated.

## Phase 3 — Frontend modularization
- **Objectives:**
  - One HTTP path, one owner for server state, one source tree.
  - Consolidate features (target §2.3) and remove the cycles between features.
- **Batches, in order of value:**
  1. **Saved items** (pilot pattern no. 2): saved homes and saved searches come out of `AppContext` into Query; the AppContext facade reads from Query.
  2. **Messaging:** merge `messaging` + `conversations`; one socket client in `src/infrastructure/realtime`; conversations come out of AppContext.
  3. **HTTP consolidation:** move each `services/apiService.ts` export group into its feature's `api/` (about 10 PRs, grouped by domain). Replace the remaining raw fetch calls (SubscriptionManagement, MyAccountPage, AgencyDetailPage, ProfileStatistics, admin, pricing, rental, villas, routeElements). Delete `src/data` and `utils/api.ts` once they have no importers.
  4. **Session/auth:** `features/auth` owns the current user; AppContext's session part becomes a thin provider; then AppContext is removed (modals → `uiStore`, search state → URL).
  5. **Root tree moves:** `config/` → `src/infrastructure` / `src/shared/config`; `utils/` → `src/shared/utils` or features; `constants*` → `src/shared/constants`; `types.ts` → re-exports only; `components/` → features (`agencies`, `billing`, `account`, `content`, `app/layout`). Shims stay.
  6. **God-component splits** (along seams, with tests first): AgencyDetailPage, MyAccountPage, SubscriptionManagement, PaymentWindow, PropertyDetailsPage, the map hooks, useListingForm.
  7. **Feature consolidation and coupling:** properties cluster, billing, agencies, open-houses + listing-events + auctions, promo → ad-slots, `src/components/property` → `features/properties`; fix the 12 feature pairs that import each other.
  8. **Query keys:** feature-owned factories; `queryKeys.ts` re-exports; remove the 46 literal keys; fix `promotionPlanKeys`.
  9. **Routing guards:** `SignedInRoute` for the private pages; `analytics` decision. Same URLs.
  10. **Dead code:** remove the verified dead files (FILE_MIGRATION_MAP "Potential removal").
- **Risks:** auth (batch 4), maps (6/7), merge conflicts. See RISK_ASSESSMENT.
- **Acceptance:**
  - Zero raw fetch to our API (grep).
  - AppContext deleted.
  - No new imports from root folders (boundary script).
  - Cycles between features at 0.
  - Type errors at or below the baseline and trending to 0.
- **Testing:** per batch, plus the full e2e suite at the end of batches 4, 6 and 7.
- **Rollback:** per PR; the AppContext facade lets batches 1–4 be reverted on their own.
- **DoD:** the frontend matches TARGET §2; shims are listed for Phase 6.

## Phase 4 — Backend domain modularization
> Implemented 2026-12-24; what was done differently and what is left: [MIGRATION_PROGRESS.md](MIGRATION_PROGRESS.md) → Phase 4.

- **Objectives:** thin controllers, services with transactions, modules with public APIs, consistent errors and validation, a safe process model.
- **Batches:**
  1. **Process:** split `server.ts` into `app.ts` + `server.ts`; start workers after the DB connects; graceful shutdown; a single `workers/index.ts`.
  2. **Low-risk modules:** `geo` (proxies), `gamification`, `analytics`, `market`, `ai`.
  3. **`listing-feeds`** (adapters move; S8 fix; mass-assignment fix S6).
  4. **`residences`** (moves; fix the service cycle; `sendServiceError` → `shared/http`).
  5. **`messaging` + `notifications`** (socket relay fix S8; email service split: provider vs templates vs per-domain senders; one template source decided).
  6. **`agencies`** (permission matrix tests first; merge the join-by-code flows; transactions).
  7. **`properties`** (submodules: listings, favorites, viewings, inquiries, open houses).
  8. **`billing`** (transactions + idempotency for the webhooks; remove the dead Stripe code after checking; one owner per subscription transition; job lock).
  9. **`promotions`** (remove the dead `promotionController.ts`, `productController.ts`).
  10. **`admin` as composition** (`adminRoutes.ts` calls module services only).
  11. **`auth`/`users` hardening** (S9 token lifecycle, socket token type).
  12. **Models into modules** (optional, last, with shims).
- **Dependencies:** Phase 2 shared/http and contract-test pattern.
- **Risks:** payments, subscriptions, agency permissions (Critical). See RISK_ASSESSMENT.
- **Acceptance:**
  - No model imports in controllers of migrated modules.
  - No DB queries in route files.
  - Every multi-document write in billing, agencies and memberships is transactional.
  - Every route has a validator.
  - `console.*` at 0.
  - Contract tests green for every migrated route group.
- **Testing:** contract tests per module; payments suites; permission matrices; socket integration test; `docker build` in CI.
- **Rollback:** per PR.
- **DoD:** the backend matches TARGET §3; the dead code listed in the audit is removed or explicitly kept.

## Phase 5 — Shared contracts & monorepo
- **Objectives:** one definition of the API DTOs for the SPA, API and `functions/`; decide on the workspace layout.
- **Scope:**
  - `contracts/` folder (TypeScript types + id helpers), consumed through aliases by the frontend, the backend (TS `paths`, compiled into `dist`) and `functions/`.
  - Decision record on `apps/web` + `apps/api` + `packages/*`: proceed only if a third consumer or deployment need appears.
- **Batches:** (1) contracts for content, properties and agencies (the types `functions/` reads); (2) other domains; (3) generate or check: optional runtime validation of API responses in dev.
- **Risks:** backend build paths (`tsc` rootDir); Docker context.
- **Acceptance:** no DTO is defined in more than one place; the `functions/` types come from `contracts/`.
- **Rollback:** revert; the types are compile-time only.
- **DoD:** contracts in place; a monorepo ADR is recorded.
- **As built (2026-12-25):** the contracts live in `backend/src/contracts/`, not a root `contracts/` folder: the
  backend's `rootDir` and both Docker build contexts see nothing outside `backend/`, and `mediaVariants` was already
  shared this way. No workspaces ([ADR-0011](decisions/ADR-0011-contracts-in-backend-no-workspaces.md)). Batch 1 done
  (content, agents, agencies, the listing's value lists, seller and core fields); progress in
  [MIGRATION_PROGRESS.md](MIGRATION_PROGRESS.md#phase-5--shared-contracts).

## Phase 6 — Final validation & cleanup
- **Objectives:** remove the temporary scaffolding and prove nothing regressed.
- **Scope:**
  - remove all shims
  - drop the root aliases (`@/components`, …) and normalise to one alias spelling (codemod)
  - delete the stale docs (after approval)
  - remove `playwright-report/index.html` from git
  - fix the local compose port
  - update `ARCHITECTURE.md`, `CLAUDE.md` and `backend/CLAUDE.md`
  - make the root `tsconfig` strict (or plan it per folder)
- **Acceptance:** full validation matrix green (the [BASELINE_VALIDATION.md](BASELINE_VALIDATION.md) commands, all pass or are explicitly accepted); prerender and sitemap diff against the Phase 1 snapshot shows only intended changes; boundary script clean.
- **Rollback:** per PR.
- **DoD:** every item in MIGRATION_PROGRESS is closed; the documents reflect the final state.
