# Authorization Architecture (backend)

## Who is calling
| Step | Where |
|---|---|
| Access token (Bearer, in browser memory only) checked: signature, expiry, type, fingerprint, user still exists | `middleware/auth.ts` → `protect` |
| Same, but a visitor may pass | `optionalAuth` |
| Refresh token (httpOnly cookie), stored hashed, replaced on every use, at most 10 per user | `modules/identity/application/refreshTokenService.ts` |
| CSRF: cookie and header must match on every change under `/api`, except `/auth/`, `/webhooks/`, `/view-stats/`, `/admin/` | `middleware/csrf.ts` |
| Socket: the same access token in the handshake | `modules/messaging/presentation/chatSocket.ts` |

## What they may do
| Rule | Enforced by |
|---|---|
| Everything under `/api/admin` needs `admin` or `super_admin` | `protect` and `checkAdminRole` on the admin router |
| Admin-only endpoints elsewhere | `checkAdminRole` on the route; older ones check the role in the handler (coupons, discount codes, bank exports, city image jobs, score recompute) |
| A listing is changed only by its seller | property controllers: 403 |
| An agency is changed by its owner and admins; admins, coupons and members' data by the owner | agency controllers; `agencyDashboardAuth` for the dashboard |
| A development is edited by its agency or members, by role | `modules/residences/presentation/developmentAuth` |
| A conversation is read and joined by its two people | conversation controllers, `chatSocket` |
| A feed belongs to one user | queries filter by owner: 404 for others |
| Who may read, attach or delete a file | `modules/media/application/storageAccessPolicy.ts` |
| The browser cannot set owner, views, promotion or approval | field lists (`properties/domain/listingFields.ts`) |
| Sign-up cannot choose an admin role | `modules/identity` |

## Adding an endpoint
1. `protect` on the route, or a comment why it is public.
2. For admins: `checkAdminRole` **on the route**, not in the handler, so the route table shows it.
3. For something owned: load it, compare the owner, answer 403 (or 404 when its existence is private).
4. Take named fields from `req.body`; never spread it into a query, `create` or `update`.
5. Add a test for a stranger. `accessControl.test.ts` already calls every protected and admin endpoint
   without a token and every `/api/admin` endpoint as a normal user, new ones included.

## Tests
`app/__tests__/accessControl.test.ts`, `app/__tests__/bodyOperators.test.ts`,
`modules/agencies/__tests__/{agencyIsolation,adminOnlyEndpoints}.test.ts`,
`modules/properties/__tests__/ownership.test.ts`, `modules/identity/__tests__/sessions.test.ts`,
`modules/messaging/__tests__/chatSocket.test.ts`, `src/__tests__/security-*.test.ts`,
`src/__tests__/developments/`.

## Security findings
Fixed, each in its own commit (S1, S2, S15 and S16 in Phase 4):

| Finding | Severity | Commit |
|---|---|---|
| **S1** MongoDB operators in a request body reached the controllers | Critical | `4d774ee` |
| **S2** Visitors' agent requests could be read and changed by any signed-in user | Critical | `42583d9` |
| **S15** (new) `POST /api/auth/sync-all-subscriptions` gave any signed-in user every account's email | Critical | `42583d9` |
| **S16** (new) `POST /api/agencies/migrate-agent-subscriptions` let any signed-in user rewrite agents' plans | High | `42583d9` |
| **S5** A visitor's place was used as a database pattern: `.*` reached agents anywhere (area inquiry, agent request) and recommended every listing (pro-buyer emails); an unclosed `(` gave a 500. Now escaped, and a place that is not text gets a 400 | High | `99c92e02d` |

Open (details of S3–S14 in [ARCHITECTURE_AUDIT.md](ARCHITECTURE_AUDIT.md) §B1):

| Finding | Severity |
|---|---|
| **P1** (new) A second payment for a plan that is still active is lost: the payment record reuses the first order's id, the unique index refuses it, the transaction rolls back and Paysera still gets `OK`. The buyer pays and nothing is recorded or extended. Reproduced in a test database; same code before Phase 4 | High |
| **S4** Paysera's callback is refused by the CSRF check, so confirmations sent to the server never arrive. Whether payments are confirmed another way needs a sandbox check | High |
| **S3** `activate-test-pro` works wherever `NODE_ENV` is not `production` | High |
| **S17** (new) `optionalAuth` accepts refresh tokens and skips the fingerprint check; the chat socket accepts them too | Medium |
| **S18** (new) Admin logo, destination and showcase uploads accept SVG; banner uploads refuse it | Medium |
| **S19** (new) A listing that fails to save gives back its place, but not the month's count | Low |
| **S20** (new) The email `POST /api/agent-requests` sends to agents puts the visitor's email, phone, place and description into its HTML unescaped (`generateAgentNotificationEmail`); the form is public | Medium |
| **S6–S14** | see the audit |
| Payment rate limiter allows 0 requests outside `production` and `development` (429 on staging) | Medium |
| `GET /api/admin/subscriptions/products` is never reached: `/subscriptions/:id` comes first | Low |
