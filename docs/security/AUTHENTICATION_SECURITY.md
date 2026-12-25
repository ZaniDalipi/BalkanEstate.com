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

A phone number may not have more digits than numbers of its country (`domain/phoneLengths.ts`, and the same list in
`constants/phoneLengths.ts` for the form).

## Passwords

Stored with bcrypt after adding `PASSWORD_PEPPER`. **Changing the pepper locks everybody with a password out**: they
would all need a reset. A new password ends every session of the account.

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
| Sign-in, one account from one address | 5 | 1, 5, 15, 30 minutes | 1 hour |
| Sign-in, one account from everywhere | 50 | 5, 15, 30 minutes | 1 hour |
| Confirming one's own password | 10 | 1, 5, 15, 30 minutes | 1 hour |
| Reset mail | 1 | 1, 5, 15, 60 minutes | 2 hours |
| Verification mail | 1 | 2, 5, 15, 60 minutes | 2 hours |
| Changing the email address | 5 | 15, 60 minutes | 1 day |
| Agency invitation code | 10 | 1, 5, 15, 60 minutes | 2 hours |
| Discount and promotion codes | 30 | 1, 5, 15 minutes | 1 hour |

An account locked by somebody else's guesses opens by itself when the wait is over.

## Google and Apple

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

A second factor for admins; a rule that some actions need a verified email address (`requireVerifiedEmail` exists and is
not used). Both are product decisions.
