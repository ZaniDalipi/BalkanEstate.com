# Going live

**Merging into `main` publishes the website by itself** (`.github/workflows/deploy.yml`), and Railway may deploy the
server from the same push. So everything under *Before* comes before the merge.

## Before

- [ ] CI is green on the branch.
- [ ] A backup of the database, and somebody who knows how to restore it.
- [ ] Settings on the server ([ENVIRONMENT_CONFIGURATION.md](ENVIRONMENT_CONFIGURATION.md)):
  - [ ] `NODE_ENV=production`
  - [ ] Node 22: the images bring it. If Railway builds without them, set `NIXPACKS_NODE_VERSION`/`RAILPACK_NODE_VERSION` to 22
  - [ ] every setting marked *always* or *in production* is there; the server does not start without them
  - [ ] `ANTHROPIC_API_KEY`, `R2_PRIVATE_BUCKET`, `REDIS_URL`
  - [ ] room styler: `ROOM_STYLER_PROVIDER=cloudflare` with `CLOUDFLARE_AI_TOKEN`; `GOOGLE_AI_API_KEY` only if it runs on Gemini
  - [ ] `GOOGLE_PLAY_PUBSUB_AUDIENCE` and `GOOGLE_PLAY_PUBSUB_SERVICE_ACCOUNT`, if Android purchases are used
  - [ ] `ALLOWED_ORIGINS`, if any website besides `balkanestateai.com` calls the API
  - [ ] no `VITE_` copy of a secret: the server refuses to start with one
  - [ ] `BACKEND_URL` is the same host the website calls (`VITE_API_URL`); otherwise signing in with Google is refused
- [ ] Cloudflare: no caching of `/api/*`, webhooks without a challenge, private bucket without a public address.
- [ ] The exposed Google key is replaced ([CREDENTIAL_ROTATION.md](CREDENTIAL_ROTATION.md)).
- [ ] App purchases, if used: Apple's root fingerprint compared once ([PAYMENT_SECURITY.md](PAYMENT_SECURITY.md)).

## Database

**No data has to be rewritten.** New fields are optional, new collections and their indexes are made at startup:
`PaymentOrder`, `AuthAttempt`, `AiDailyUse`, `SecondFactor`. Signed-in people stay signed in, except admins.

Worth a look afterwards, reading only: that these four collections have their unique indexes, and
`GET /api/admin/payments/orders` for payments that were under way during the release (they wait in `review`).

## The order

1. **Staging** with its own database and keys: deploy both, go through the list in [SECURITY_TESTING.md](SECURITY_TESTING.md#by-hand-on-staging).
2. **Server and website close together, the server first.** The old website goes on working for visitors, but some
   agency screens need the new one, and no admin can change anything on the old one (it cannot ask for the confirmation). Check
   `/health` for the commit, and the log for `[ENV WARNING]`.
3. **Website.** Merging publishes it. To keep the order, turn off Railway's automatic deploy or deploy the server from the branch first.
4. **Every admin signs in at once** and connects an authenticator app; before that, a password alone could connect one.
   Have two super admins, so that one can help the other.
5. **Try** signing in, search, a listing, a message, a photo, the admin panel.

## The first day

- [ ] Sentry: new kinds of errors
- [ ] `403` and `429` in the log: real people among them?
- [ ] `payment.rejected`, orders in `review`
- [ ] Violations of the content policy in the browser's console on pages with videos, tours and maps
- [ ] Feeds imported their listings

## Going back

- **Website**: Cloudflare Pages → Deployments → *Rollback* to the one before.
- **Server**: Railway → Deployments → *Redeploy* the one before. The old version ignores the new collections and fields,
  so the database needs no step back.
- **To know when going back**: a session that was renewed by the new version goes on. Orders in `paid` or `review` are not known to
  the old version: settle them first, or by hand from Paysera's panel. The old version accepts Apple purchases
  without checking them and has none of these controls: go back for hours, not for weeks.
- **Without a release**: `RATE_LIMITS` for a limit that is too tight, `MONGODB_QUERY_TIMEOUT_MS=0` for a query that is
  stopped too early, `ADMIN_IP_CHECK=false` when admins are locked out, `ALLOWED_ORIGINS` for a refused website.
- **One phase only**: each phase is one merge commit on `security/platform-hardening`
  (`git log --first-parent`). Later phases build on earlier ones, so take them back from the last one.

## Regularly

| When | What |
|---|---|
| Weekly | Dependabot, advisories in CI, security events |
| Monthly | Orders against Paysera, AI costs, who is admin |
| Twice a year | Restore a backup, Cloudflare's address ranges, access lists |
| Yearly | Replace credentials, read these pages against the code |
