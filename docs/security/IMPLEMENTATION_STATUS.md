# Security hardening: implementation status

"Verified" means the tests named for a control were run and passed. It never means "the application is secure".

| # | Control | Status | Phase |
|---|---|---|---|
| 1 | Admin route protection | Verified | 1, 2 |
| 2 | Object-level authorization | Verified | 1, 2 |
| 3 | API keys and secrets | In progress | 1, 4 |
| 4 | Server-authoritative pricing | Pending | 3 |
| 5 | Numeric validation | In progress | 1, 3 |
| 6 | Payment verification | Pending | 3 |
| 7 | Coupon redemption | Pending | 3 |
| 8 | Registration and privileges | Verified | 2 |
| 9 | Authentication and codes | Verified | 2 |
| 10 | AI security | Pending | 4 |
| 11 | Safe rendering (XSS) | Pending | 4 |
| 12 | File uploads | Pending | 4 |
| 13 | Git secrets and deployment settings | Pending | 5 |
| 14 | MongoDB query safety | In progress | 1, 4 |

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
