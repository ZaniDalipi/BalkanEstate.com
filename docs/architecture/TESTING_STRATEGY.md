# Testing Strategy (backend)

Jest with ts-jest, supertest and an in-memory MongoDB. No test calls a real service: providers are mocked,
payments are signed with a test password, and the in-memory database is started per file.

## Layers
| What | How | Where |
|---|---|---|
| Rules | plain functions, no database (`SKIP_TEST_DB`) | `modules/<m>/__tests__/`, `src/__tests__/` |
| Use cases and queries | in-memory MongoDB | same |
| Endpoints | the real `createApp()` with supertest, or one router | same |
| The whole contract | snapshots: the route table with middleware, 88 models with indexes, 30 schedules | `app/__tests__/appContract.test.ts` |
| Access | every protected and admin endpoint, found from the route table | `app/__tests__/accessControl.test.ts` |
| Start and stop | jobs registered once, sockets, server and database closed | `app/__tests__/gracefulShutdown.test.ts`, `infrastructure/jobs/__tests__/` |
| Architecture | `npm run check:boundaries`, `npm run lint` | `scripts/`, `eslint.config.mjs` |

## What the Phase 4 brief asked to cover
| Area | Tests |
|---|---|
| Unauthorized access, expired, forged and refresh tokens, privilege escalation | `accessControl`, `adminOnlyEndpoints`, `security-*` |
| Refresh token used twice, sign out everywhere | `modules/identity/__tests__/sessions` |
| Cross-agency access | `agencyIsolation`; residences: `src/__tests__/developments/` |
| Ownership of listings and files, membership of a conversation | `ownership`, `storage-access-policy`, `chatSocket` |
| Creating and editing listings, plan limits, two at once | `listingPlanLimits`, `ownership`, `newListing`, `properties` |
| Entitlements | `listingEntitlement`, `listingPlanLimits` |
| Webhook signature, repeated and simultaneous payments | `payseraPayments` (replica set) |
| Residence consistency | `src/__tests__/developments/` |
| Feed import duplicates, cancelled jobs | `src/__tests__/listing-feeds/` |
| Cache never shares private answers | `api-cache-isolation` |
| Media ownership and deletion | `storage-access-policy`, `media-retention-policy`, `listing-archive` |
| Scheduled jobs | `appContract`, `scheduledJob`, `billingJobs` |
| Chat socket | `chatSocket` |

Not covered by tests: Google Play and App Store notifications end to end, the Stripe legacy webhook, video
generation, the listing socket.

## Writing one
- `src/__tests__/setup.ts` offers `createMockUser`, `csrfHeaders`, `getAuthToken`, `readRefreshCookie`.
- `process.env.SKIP_TEST_DB = 'true'` at the top: no database. `KEEP_TEST_DATA`: data stays between the file's tests.
- Transactions need `MongoMemoryReplSet`; see `payseraPayments.test.ts`.
- Folders are named `__tests__`, or jest never runs them.
- A test changes only when the behaviour was meant to change; say so in the commit.

## Run
```bash
cd backend && npm test
```
```bash
cd backend && npx jest modules/billing
```

## Known
- `src/tests/` holds four suites (1,526 lines) that never ran: wrong folder, and they import vitest or
  modules that no longer exist. What they meant to check is now covered by `listingPlanLimits`, `ownership` and
  `listingEntitlement`. They are kept until you agree to delete them, together with
  `listingCarryoverService.ts`, which only they use.
- `feed-delete-stops-jobs` › "stops its running fetch right away" depends on timing and failed once on an
  overloaded machine; it passes alone.
- `large-dataset-performance` takes minutes and is best run alone.
