# Accounts, codes and sessions

Code: `backend/src/modules/identity`. Website: `src/shared/api`, `src/features/auth`.

## Registration

Only the fields of `domain/accountFields.ts` are read. Role, verification, subscription, credits, limits and agency
ownership cannot be set by the person; sending them changes nothing. Roles somebody can take themselves: `buyer`,
`private_seller`, `agent`.

An email address that already has an account is answered with 409 `EMAIL_TAKEN`, so the form can offer to sign in or to
reset the password. This does tell whether an address is registered. That is a choice for the people who forgot their
account; the `signup` limit per visitor keeps it from being used on long lists. Signing in, resets and verification mails still do
not tell. A licence number that is taken is refused without saying so.

Names lose invisible characters and text direction marks (`cleanName`), so nobody can look exactly like somebody else.

A phone number may not have more digits than numbers of its country (`domain/phoneLengths.ts`, and the same list in
`constants/phoneLengths.ts` for the form).

## Passwords

Stored with bcrypt after adding `PASSWORD_PEPPER`. **Changing the pepper locks everybody with a password out**: they
would all need a reset. A new password ends every session of the account.

bcrypt reads 72 bytes and ignores the rest, so a new password may have at most 72 (a Greek or Cyrillic letter takes two).
Older, longer ones go on working.

## Tokens

| | Access token | Refresh token |
|---|---|---|
| Life | `ACCESS_TOKEN_EXPIRES_IN`, 1 hour by default | `REFRESH_TOKEN_EXPIRES_IN`, 7 days by default |
| Kept in | Memory of the page | `httpOnly` cookie, `Secure` and `SameSite=Strict` in production, sent to `/api/auth` only |
| On the server | Not stored; tied to `sessionVersion` | SHA-256 hash, at most 10 devices per account |

- Every use of a refresh token replaces it. The same token within 60 seconds is accepted (two tabs, a retry). Later it
  counts as copied: that sign-in ends everywhere and `auth.token_reuse` is recorded.
- A new password, a new email address, "sign out everywhere" and losing an admin role raise `sessionVersion`: access
  tokens that are still running stop working at once, open connections are closed.
- Tokens are never in a response body except the access token, and never in `localStorage`.
- If `REFRESH_TOKEN_EXPIRES_IN` changes, change `SESSION_HINT_MAX_AGE_MS` in `src/shared/api/tokenService.ts` too.

## Mailed links

256 random bits, stored as a hash, usable once. A password reset is valid for 30 minutes. A new link replaces the old
one. The answer is the same whether or not an account exists.

## Guessing

Two layers. The limits per visitor are in [RATE_LIMITING.md](RATE_LIMITING.md). The growing waits per account are in
`domain/attemptPolicy.ts` and live in the database, so they hold across instances and restarts:

| What | Free tries | Then waits of | Forgotten after |
|---|---|---|---|
| Sign-in, one account from one address | 5 | 1, 5, 10, 15, 30, 45 minutes | 2 hours |
| Second step of an admin | 5 | 1, 5, 10, 15, 30, 45 minutes | 2 hours |
| Sign-in, one account from everywhere | 50 | 5, 15, 30 minutes | 1 hour |
| Confirming one's own password | 11 | 1, 5, 10, 15, 30, 45 minutes | 2 hours |
| New accounts from one visitor | 10 | 1, 5, 10, 15, 30, 45 minutes | 2 hours |
| Reset mail | 1 | 1, 5, 15, 60 minutes | 2 hours |
| Verification mail | 1 | 2, 5, 15, 60 minutes | 2 hours |
| Changing the email address | 5 | 15, 60 minutes | 1 day |
| Agency invitation code | 10 | 1, 5, 15, 60 minutes | 2 hours |
| Discount and promotion codes | 30 | 1, 5, 15 minutes | 1 hour |

The failure that is one too many (the sixth wrong password) is answered with the wait at once: 429 `RATE_LIMITED` with
`retryAfter` in seconds, also as a `Retry-After` header. The sign-in window and the second step count it down
(`src/features/auth/waiting`). The website repeats a signed-in request once after a 401, which is why confirming a
password has twice as many tries.

An account locked by somebody else's guesses opens by itself when the wait is over.

## Two-step sign-in for admins

Every account with the role `admin` or `super_admin` needs it; there is no switch to turn it off. Code:
`domain/{totp,recoveryCodes,secondStepPolicy}.ts`, `application/{secondFactor,secondStepTicket}.ts`; website:
`src/features/auth/two-step`.

- **The first step** (password, Google, Apple, a reset or verification link) gives an admin no session but a ticket: a
  token for ten minutes that opens nothing except the second step.
- **The second step** is a six-digit code of an authenticator app (RFC 6238, 30 seconds, one step early or late), or one
  of ten recovery codes. A code counts once. Wrong ones start the waits above.
- **The first time** the ticket connects the app: a QR code, a first code, then the recovery codes, shown once.
- **A session that had it** says `mfa: true` in both tokens. Requests, renewals and open connections of an admin account
  without it are refused (`401 SECOND_STEP_REQUIRED`). Somebody who becomes an admin has to sign in again.
- **Stored** in the collection `SecondFactor`: the app's secret encrypted with `FIELD_ENCRYPTION_KEY`, recovery codes as
  hashes. The person gets a mail when it is set up, removed, or a recovery code is used.
- **A new phone**: Account → Security → *Move to a new phone*, with a code of the old one. Signs out everywhere.
- **Phone and codes lost**: another super admin resets it in the user's details, with a code of their own app. The last
  super admin: `RESET_ADMIN_EMAIL=… npm run admin:reset-two-step` in `backend` (production also needs
  `CONFIRM_PRODUCTION=yes`). Keep at least two super admins.

Until an admin has connected an app, whoever knows the password can connect theirs. So admins set it up right after the
release.

## Confirming a change

Before any change in the admin area the admin proves who they are once more: `POST /auth/confirm-change` with the
password or a code of the app. The answer is a signed token for 60 seconds (`CHANGE_CONFIRMATION_SECONDS`), which goes
along as `X-Change-Confirmation`. One change that saves in several steps, or a few in a row, so ask once.

- The token lives only in the memory of the page that asked. A session taken elsewhere can look, but change nothing.
- It belongs to one admin and ends with "sign out everywhere". It signs nobody in.
- Wrong passwords and codes count towards the same waits as elsewhere.
- An admin without a password (Google only) uses a code.
- On the website the shared HTTP client does all of it: a refusal with `CONFIRMATION_REQUIRED` opens the dialog
  (`src/features/auth/confirm-change`), then the same request goes again. Screens need no code for it.

It does not help against somebody who sits at the admin's open browser and knows the password, nor against a harmful
script inside the page itself during those 60 seconds.

## Google and Apple

One rule for both (`application/externalSignIn.ts`):

- The provider must say that the address is verified; otherwise the sign-in is refused.
- **Confirmed account with the same address**: joined, the password stays.
- **Account that was never confirmed**: somebody else may have made it with this address and be waiting for its owner. It
  goes to the person who just proved the address; its password, open links, sessions, other provider link and push
  devices are removed (`auth.unconfirmed_account_claimed`). A reset link sent to the address does the same.
- **The answer belongs to the browser that asked**: a random `state` in an `httpOnly` cookie for ten minutes
  (`presentation/oauthState.ts`). The cookie is set by the host the website calls, so `BACKEND_URL` must be that same host.

Sign in with Apple cannot work as it is: Apple answers with a POST when it is asked for a name or an address, only GET
is registered, and its identity token is not read. It appears only when the Apple settings are filled in: leave them empty.

Set the exact return addresses at the provider and nothing wider: `<BACKEND_URL>/api/auth/google/callback` and the Apple
equivalent. See [OAUTH_SETUP.md](../setup/backend/OAUTH_SETUP.md).

## Open connections (Socket.io)

The same token rules as a request, encrypted in production, at most 20 connections per account, 60 events in 10 seconds
per connection. Joining a conversation asks whether the person takes part in it. The connection closes when the session
ends. With more than one instance, live messages reach only people connected to the same instance: no Redis adapter is
installed. Messages themselves are stored and never lost by this.

## Signing out on the website

`useAccountBoundary` wipes the answers in memory and the personal traces on the device when somebody signs out, when the
session ends, or when another person signs in.

## Not there

A second step for people who are not admins; a rule that some actions need a verified email address
(`requireVerifiedEmail` exists and is not used). Both are product decisions.
