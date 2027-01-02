# Security hardening: implementation status

"Verified" means the tests named for a control were run and passed. It never means "the application is secure".

| # | Control | Status | Phase |
|---|---|---|---|
| 1 | Admin route protection | Verified | 1, 2 |
| 2 | Object-level authorization | Verified | 1, 2 |
| 3 | API keys and secrets | Verified | 1, 4 |
| 4 | Server-authoritative pricing | Verified | 3 |
| 5 | Numeric validation | Verified | 1, 3 |
| 6 | Payment verification | Requires external configuration | 3 |
| 7 | Coupon redemption | Verified | 3 |
| 8 | Registration and privileges | Verified | 2 |
| 9 | Authentication and codes | Verified | 2 |
| 10 | AI security | Verified | 4 |
| 11 | Safe rendering (XSS) | Verified | 4 |
| 12 | File uploads | Verified | 4 |
| 13 | Git secrets and deployment settings | Requires external configuration | 5 |
| 14 | MongoDB query safety | Verified | 1, 4 |

## Phase 1 — foundations

- `middleware/security.ts` split into one file per concern (`middleware/security/`).
- Operator and prototype keys are removed **after** the body is parsed. Before, the step ran while there was no body
  yet, and Express 5 threw away its changes to the query, so it protected nothing.
- `shared/validation` (readers that return only the named fields), `shared/authorization` (decisions, permissions,
  ownership), `infrastructure/security` (redaction, visitor address), `infrastructure/audit/securityEvents`.
- `config/environment`: every variable the server reads, checked at startup; reports names, never values.
- Admin actions are written to the activity log (`logAdminAction` did nothing before).
- Errors: no internal text in production answers, clear 4xx for broken or oversized bodies, JSON 404 under `/api`.
- Error reports to Sentry leave without body, cookies, query, email address or secrets.
- Limiters and logs count the real visitor: Cloudflare's header is believed only from Cloudflare's addresses.

## Phase 2 — identity and access

- **Admin area.** One table (`modules/administration/domain/adminRoutePermissions.ts`) names the permission of every
  address; an address without a rule is refused. A `Host` header no longer grants access. Settings changes ask for the
  password again. Taking an admin role away signs the person out everywhere.
- **Sessions.** Refresh tokens are stored as hashes, rotate on every use, and a stolen (reused) one ends that sign-in.
  A new password, a new email address or "sign out everywhere" ends access tokens at once.
- **Codes.** Reset and verification links are 256-bit, stored as hashes, single use, short-lived; mails and guesses are
  counted in the database with growing waits, for unknown accounts too. Answers do not tell whether an account exists.
- **Registration and profile.** Only the fields of `modules/identity/domain/accountFields.ts` are read.
- **Agencies.** Owner, admin and member are told apart. An owner can no longer remove (and so downgrade) somebody who
  is not a member, or add somebody who did not ask to join. Members see only their own listings and leads; money,
  exports and handing out leads are for owner and admins. Codes, plan and coupons are off the public page.
- **Private data on public pages.** Tenant names and rental notes, scanned licences, how a featured agency paid, other
  people's valuations and clients' contact details in agent requests are no longer readable by others.
- **Conversations.** A photo must have been uploaded to the same conversation; the storage key is the server's.
- **Open connections.** Same token rules as requests, per-person limit, event limit, closed when the session ends.
  Drafts and listings under review are announced to their owner only.
- **Requests made by the server.** TikTok links are opened only on TikTok's own hosts, on every redirect.

Tests: `modules/{identity,administration,agencies,messaging,properties}/__tests__`,
`__tests__/security/{public-responses,tiktok-link}`, `InquiryTable.test.tsx`, `ConfirmPasswordField.test.tsx`.

On the modular branch the new code sits in the existing modules: the admin-area permission table and guard in
`administration`, the agency roles in `shared/authorization/agencyPolicy.ts` (billing reads them too), invitation codes
in `agencies`, open connections (`setupRealtime`) in `messaging`, the live-session check in `identity`, the listing
event rules in `properties/domain/propertyEvents.ts`, the admin network rule in `shared/network`, and the counted
attempts (`AuthAttempt`) in `infrastructure/security`, because identity and agencies both use them.
Changed on purpose: the "whitelisted domain" case in `security-admin-vpn.test.ts` (it expected the `Host` header to
open the admin area).

Not included: a second factor (TOTP) for admins. It needs a product decision on enrolment and recovery.

## Phase 3 — financial integrity

- **Prices.** `modules/billing` works out plan, price, discount, currency, period and rights on the server, in cents.
  The browser sends a product and a code, nothing else that counts. Owners still set the prices of their listings;
  "negotiable" (0) and starting prices are unchanged.
- **Online payments.** Every checkout has a stored order. A Paysera message counts only with a valid signature, for our
  project, for that order, in its currency and for its amount; it is handled once, in any order of arrival. Whatever
  does not fit waits in `review` for an administrator (`/api/admin/payments/orders`). Refunds are recorded there.
- **App stores.** Apple transactions are checked up to Apple's root certificate and Google's messages by their signed
  token. Before, an Apple purchase was believed without that check. One purchase belongs to one account.
- **Codes and coupons.** Each use is claimed in one conditional write, so the last one goes to one person; it is given
  back when the work fails. Wrong codes are counted per person. A code made for somebody works for them only.
- **Free offers.** One free agency year per account and one free featured trial per owner, also after an agency is
  deleted and made again. None of them needs a card or turns into a charge.
- **Numbers.** Listings, units, buildings, imports, codes, plans, sales and lists have limits (`listingNumbers`,
  `unitRules`, `pagingOf`). Studios, basements and half bathrooms are allowed. No model stores an endless number.

Tests: `modules/{billing,promotions,properties}/__tests__`, `modules/agencies/__tests__/agencyCodes`,
`unit-rules-prefill`, `src/features/payments/tests/planProductId.test.ts`.

On the modular branch: the code guess guard is `infrastructure/security/guessGuard.ts` (billing and promotions both
use it), the coupon, discount-code and featured-agency routes live in `promotions`, the featured placement jobs
(`promotionJobs`) too, and the plan-id rule is `planProductId` in the payments feature's `domain/checkout.ts`.

External configuration (control 6): Paysera project and password, `GOOGLE_PLAY_PUBSUB_AUDIENCE`,
`GOOGLE_PLAY_PUBSUB_SERVICE_ACCOUNT`, the App Store settings. Without them these messages are refused. Tests use
made-up accounts and certificates; no real provider was contacted.

To know:
- The agent trial in the code is **7 days with 10 listings**, not 30 days. It was left as it is.
- Payments started before this version is deployed and finished after it land in `review`.
- The web payment window is switched off in the frontend (`PAYMENTS_COMING_SOON`).
- Joining an agency with a code still replaces the person's own plan, as before.

## Phase 4 — data and content

- **AI.** Every call goes through `modules/ai` (`askGemini`): signed-in accounts only, our instructions apart from what
  people or listings say, a fixed answer shape that is checked field by field, 45 seconds at most, and the approved
  Gemini models only. An answer fills in a search or a text; it never decides who may do what. Besides the quotas of
  the plans there is a daily ceiling for the whole site and a tenth of it per account
  (`GEMINI_DAILY_TEXT_CALLS`, `GEMINI_DAILY_IMAGE_CALLS`). The key stays on the server.
- **Database.** Requests become plain values or are refused before they reach a query; inquiries, plans and site content
  take named fields only; queries and aggregations stop after `MONGODB_QUERY_TIMEOUT_MS`. Public agency, business and
  promotion pages no longer carry the owner's private email and phone, nor what a promotion cost.
- **Rendering.** One place each for links to other sites (`externalUrl.ts`), for article HTML (`sanitize.ts`) and for
  the bubble over a parcel. The models refuse `javascript:` and the like in every field shown as a link. What people
  typed is shown as text in emails. Exported cells cannot become formulas.
- **Files.** `modules/uploads` is the only way in: a list of kinds with sizes and counts, the content checked by its
  first bytes, never SVG or HTML. Photos are drawn anew, which drops their metadata. Licences and certificates may be
  PDFs, which are private and only downloaded. Pictures from other sites are fetched behind the guard that keeps
  private networks out of reach. The map and cadastre proxies hand out pictures and data only.

Tests: `modules/{ai,uploads,valuation}/__tests__`, `security/{safe-content,database-queries}`,
`media-uploads-go-to-r2`, `src/tests/security`.

To know:
- No virus scanner is connected. `setUploadScanner` is the place for one; once connected, a file it cannot check is refused.
- The PDF check reads the plain parts of a file, not its compressed ones; that is why PDFs are never shown on our pages.
- Logos can no longer be SVG. PDFs of licences were offered before but always failed; now they work.
- Older documents keep a bad link until it is changed; the pages do not turn it into a link.
- `xssSanitizer` still escapes quotes in some typed fields before they are stored ("O'Brien"), as before.
- Refusals of a file are answered in English, with a `code`.

## Phase 5 — transport, limits and delivery

- **Limits.** One table (`infrastructure/rateLimiting/rules.ts`) with every limit, per visitor or per account; shared by
  all instances through Redis. `RATE_LIMITS` changes a number without a release. Sign-in counts wrong passwords only,
  the payment limit no longer counts reading, the admin panel gets room to work, and public forms, trackers and uploads
  that had no limit have one. A flood is turned away before its body is read.
- **Headers.** The website sends HSTS, `object-src 'none'`, `base-uri 'self'` and may be framed by itself only. The API
  sends a strict policy with the players and tours we embed. The website's own header had switched off the microphone, so
  voice search could not work; it is allowed for our own pages now.
- **Bodies.** 1 MB, and 10 MB only where articles, units and feed samples are sent.
- **Other websites.** One list of allowed origins; in development a name that merely contains "localhost" is refused.
- **Caching.** What a signed-in person reads is `no-store`. Signing out, or signing in as somebody else, wipes the
  answers in memory and the personal traces on the device (`useAccountBoundary`). Before, signing out kept them.
- **Git and delivery.** `scripts/security` finds credentials before a commit (`npm run hooks:install`) and in CI, and
  checks the built website for source maps, server settings and keys before it is published. Workflows can only read the
  code; build files are kept for a day; the backend and website tests run in CI; Dependabot tells about updates.
  `.env.example` files hold names only, and a test keeps the server's equal to the list in the code.
- **Dependencies.** Removed what nothing used: both old Google AI packages, `docker`, `dicebear`, `resend`, `stripe`,
  `web-push` and `rss-parser` from the website, `express-mongo-sanitize` from the server. Updated `vite`, `maplibre-gl`,
  `react-router`, `dompurify`, `sharp`, `mongoose` and the database driver. Advisories of critical or high severity in
  what is shipped went to 0 for the website; the server still has some that need a new major version.

Tests: `security/{transport,environment}`, `general-rate-limit`, `redis-rate-limit-store`, `ai-rate-limit`,
`api-cache-isolation`, `useAccountBoundary.test.tsx`, `src/tests/security/secretScan.test.ts`.

External configuration (control 13): replacing the credentials that were ever in Git or in a browser, restricting the
Google keys, GitHub's own secret scanning and branch protection. See `CREDENTIAL_ROTATION.md`.

To know:
- Without `REDIS_URL` every instance counts for itself.
- A full `script-src` policy is not enforced on the static website: advertising and analytics load scripts from hosts
  that change. Article and user HTML is cleaned instead.
- There is no page made to be embedded on other websites. If one is made, give that address its own `frame-ancestors`.
- Unfinished listings stay on the device after signing out; they are stored per account and expire after three days.

## Phase 6 — verification and documentation

- The 14 other pages of this folder. `security/docs-in-step.test.ts` fails when a setting, a limit, a kind of upload, a
  permission of a residence or an event that needs a look is missing in them.
- Ten server suites and one website suite had failed since before this work (88 and 2 tests). They described an older
  product or did not start at all. They were corrected; nothing in the product was changed for them.

| Suite | What was wrong | Now |
|---|---|---|
| `storage-access-policy` | Its accounts were wiped after the first test; it expected Cloudinary addresses | Accounts per test; public photos keep their own address; the path trick is sent so that it reaches the server |
| `propertyImageUpload` | A half-made stand-in for `sharp`, Cloudinary addresses | Real pictures into a pretend R2 |
| `payment-integration`, `payments` | A second database connection, a registration address that never existed, tests that skipped themselves | The shared database, a real sign-in, every test runs. Something that is not a country code is a 400 |
| `payment-services` | Expected the provider "web" | Expects Paysera |
| `security-cookie-flow` | Expected the refresh token in the answer's body | Expects that it is **not** there |
| `renewalBugTest` → `monthly-listing-allowance` | Tested a function that no longer exists (30 more listings per month of the plan) | Tests today's rule: a monthly allowance that starts again each month |
| `admin-content-image-uploads`, `market-pages-api`, `media-uploads-go-to-r2`, `pricing-empty-state` | Incomplete stand-ins, a missing model, a test file counted as code | Completed |

### Found while checking a fresh copy

`backend/.gitignore` had the rule `uploads/`, which also matched the new code in `backend/src/modules/uploads`. It worked on
the machine where it was written, but the code was missing in Git, so a fresh copy of phases 4 to 6 did not build. The rule
now means only the folder at the top, and the module is in Git from phase 4 on.

### Results of the last run

| Check | Result |
|---|---|
| Server tests | 260 suites, 2,777 tests, all passed |
| Website tests | 545 files, 3,925 tests passed, 1 skipped (as before) |
| Server types and build | No errors |
| Website types | 72 known errors, as before this work, none new |
| Website build and `build:check` | Passed, 837 files |
| `secrets:scan` | No credentials |
| Lint | The project has no lint script |
| Fresh clone of the branch | `npm ci` and both builds pass |
| Browser tests (`e2e`, desktop Chrome, local servers, made-up data) | The branch and `main` fail the same 14 tests; in those looked at, a dialog covers the button the test wants, or a public list carries raw ids (below). One test failed once on the branch and passed when repeated twice; two failed on `main` only. Not run: the phone project, and a comparison of the "does not scroll sideways" checks |
| By hand in a browser, same setup | All 26 admin tabs, account, inbox, pricing: no refused or failed request. Signing out removes the personal traces |

Not tested: real providers (Paysera, Apple, Google Play, Gemini, Claude, R2, Resend), a hosted staging, and load.

To know, found on the way and not changed: a unit's listing carries the ids of its residence, building, floor and unit
unmasked in the public list (`main` does the same; `e2e/id-obfuscation` reports it). Ids are no protection here: every
route checks the owner.

### Phases 4 to 6 on the modular branch

The same controls, placed in this branch's modules: `modules/uploads` as on `main`; the limits in
`infrastructure/rateLimiting` (`limiterFor(name)`, one table in `rules.ts`) replace `middleware/rateLimiter.ts`,
`redisRateLimitStore.ts` and `middleware/security/rateLimiters.ts`; a document upload is
`modules/media/application/documentUpload.ts`; the account boundary of the website is in `src/features/auth`
(`data/deviceTraces.ts`, `data/lastAccount.ts`, `presentation/hooks/useAccountBoundary.ts`) and runs in the app provider,
which also empties the conversations on sign-out; the parcel popup is `src/features/map/presentation/components/cadastre/parcelPopup.ts`.

Different from `main`, on purpose: every text AI feature stays on Claude. The answer readers of `main` are used (chat
history and listings read by `ai/domain/chatInput.ts`, replies cut to 2,000 characters, valuation opinions kept near our
own number, city figures only for the cities asked), but no text goes to Gemini, and Gemini's daily counter
(`AiDailyUse`) is not brought in: the Claude monthly budget and the plan quotas already bound the cost. A visitor's
valuation is counted under one shared visitors' account, as before. `answers.test.ts` keeps the checks of the readers;
its Gemini-only checks (daily call setting, Gemini retries) are left out with that code.
