# Tests

Everything runs on your computer with a throwaway database, made-up accounts and pretend providers. No test talks to a
real provider, sends an email or uses real data. **Never point a test at production.**

## Running them

| What | Where | Command |
|---|---|---|
| Server, all | `backend` | `npm run test:ci` |
| Server, one part in four | `backend` | `npm run test:ci -- --shard=1/4` |
| Server, security only | `backend` | `npm run test:ci -- --testPathPattern='security\|modules/'` |
| Server, types | `backend` | `npx tsc --noEmit` |
| Website, all | root | `npx vitest run` |
| Website, build | root | `npm run build && npm run build:check` |
| Credentials in the code | root | `npm run secrets:scan` |
| Nothing left out of Git | root | `git status --ignored --short` must list no source code |

There is no lint script in this project. The first server test downloads a MongoDB program once. `npm test` in `backend`
checks types while testing and needs far more memory; `test:ci` leaves that to `tsc`.

CI does the same for every pull request and every push to `main` or `develop`: credentials, types, build, server tests in four parts, website tests, and a report of
advisories. The website's code has 72 known type errors that are older than this work; CI fails when there are more.

## What proves what

| Control | Tests (`backend/src` unless `src/`) |
|---|---|
| 1 Admin routes | `modules/adminAccess/__tests__`, `security-admin-vpn` |
| 2 Ownership | `security/authorization`, `security/public-responses`, `modules/{agencyAccess,messaging}/__tests__`, `storage-access-policy` |
| 3 Keys and settings | `security/{environment,redaction}`, `modules/ai/__tests__` |
| 4 Prices | `modules/billing/__tests__/{billingRules,checkout}` |
| 5 Numbers | `security/validation`, `modules/properties/__tests__/listing{Numbers,Input}` |
| 6 Payments | `modules/billing/__tests__/{checkout,appleJws,storePurchases}`, `payments`, `payment-integration` |
| 7 Codes | `modules/promotions/__tests__`, `modules/agencyAccess/__tests__/agencyCodes` |
| 8 Registration | `modules/identity/__tests__/accountFields` |
| 9 Sign-in and codes | `modules/identity/__tests__/{accountSecurity,sessions,secondStep,secondStepRules,changeConfirmation,externalSignIn}`, `security-cookie-flow`, `src/features/auth/{two-step,waiting,confirm-change}`, `src/shared/api/changeConfirmation.test.ts`, `src/…/AuthModal.login.test.tsx` |
| 10 AI | `modules/ai/__tests__`, `ai-rate-limit` |
| 11 Rendering | `security/{safe-content,typed-text}`, `src/tests/security/safeContent` |
| 12 Files | `modules/uploads/__tests__`, `propertyImageUpload`, `media-uploads-go-to-r2` |
| 13 Git and builds | `src/tests/security/secretScan`, `npm run secrets:scan`, `npm run build:check` |
| 14 Database | `security/{database-queries,request-pipeline}` |
| Headers, limits, connections, cache | `security/transport`, `general-rate-limit`, `modules/realtime/__tests__`, `api-cache-isolation`, `src/…/useAccountBoundary.test.tsx` |

## Writing one

Take `signInAs`, `appWith` and `makeAgency` from `__tests__/security/helpers.ts`. For something that belongs to somebody,
test four callers: the owner, a stranger, a visitor and an admin. Test that the normal way works, not only the refusal. Use
`example.test` addresses and `fixture` values so that the secret scanner stays quiet. A repaired hole gets a test that
fails without the repair. Do not weaken a test to make it pass.

## By hand, on staging

- [ ] Register, confirm the email, sign in, sign out, sign in as somebody else: nothing of the first person is left.
- [ ] Sign in with a real Google account: a new one, and one whose address already has a confirmed account here.
- [ ] Six wrong passwords: a countdown of one minute, longer each time somebody goes on.
- [ ] Sign in as an admin: connect an app, save the recovery codes, sign out, sign in with a code and with a recovery code.
- [ ] Reset a password; the old session ends.
- [ ] Create a listing with photos, edit it, look at it signed out.
- [ ] Send an inquiry and a message with a photo.
- [ ] Agency: owner, agency admin and member see what [the matrix](AUTHORIZATION_POLICIES.md) says.
- [ ] Residence: explorer, scenes, a unit linked to a listing.
- [ ] Admin: open every tab, save a setting (it asks for the password).
- [ ] Voice search, map, room styler, a video tour, sharing a link.
- [ ] A payment with Paysera's test mode, once payments are switched on.

## Packages

- Dependabot opens grouped updates. Read the change log, let CI run, merge patches weekly.
- The advisory report in CI does not fail the build: read it once a week. An advisory that is *critical* or *high*, in
  something we ship and reachable by a visitor, is repaired within days; the rest with the next update.
- `npm ci` everywhere, never `npm install` in CI. A changed lock file belongs into the same commit as its reason.
- Before adding a package: is it needed, maintained, and small?

Open today:

- `mongoose` 9: advisories in the driver's address lookup and in a sign-in method we do not use. It touches every query,
  so it is a change of its own.
- The HTML readers behind `cheerio`, used for feeds: the newest `cheerio` (1.2.0) still uses the old ones.
- `@sentry/node` 11, `i18next` 26 and `i18next-http-backend` 4: new major versions, advisories of moderate or low severity.

`nodemailer` stays on 10 for now: 11 appeared on 22 December 2026 and refuses addresses that 10 still repairs.
