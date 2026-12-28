# Replacing credentials

Nothing here happens by itself: no script of this repository revokes or replaces a key. Do these steps by hand, one
credential at a time, and tick them off somewhere private. **Never paste a value into an issue, a chat, a commit or a
screenshot.**

## Do this now

A Google AI key was exposed before. Whoever copied it can use it until it is revoked; taking it out of the code or
making the repository private does not help.

- [ ] **Google AI key** (only if the room styler runs on Gemini; otherwise just delete it). Google Cloud → APIs & Services → Credentials. Make a new key in a project of its own, restricted
      to the *Generative Language API*. Put it into Railway as `GOOGLE_AI_API_KEY`, restart, try the room styler.
      Then **delete** the old key and remove `GEMINI_API_KEY` from Railway.
- [ ] Look for any `VITE_GEMINI…`, `VITE_GOOGLE_AI…` or similar in GitHub's secrets, Cloudflare Pages and Railway, and delete it.
- [ ] **Google Maps key.** It is public by design. Restrict it to our websites and to the Maps JavaScript and Places APIs. If it
      had no restriction or could call Gemini, replace it as well.
- [ ] Billing of the last months: usage by key and API. Unknown use → ask Google for a review.
- [ ] Budget alert and daily quota on both projects.
- [ ] Every other credential that was ever in Git, in a chat or in a website build: replace it, in the order below.
      `git log -p --all -S'<name of the setting>'` finds where a **name** was used; do not paste values into tools.
- [ ] GitHub → Settings → Code security: secret scanning and push protection on.
- [ ] `npm run hooks:install` on every computer that commits.

Git history was not rewritten. After a key is revoked its old value is harmless; rewriting is optional and breaks every
clone, so decide it separately.

## The order, for any key

1. **Make** the new one, with the smallest rights.
2. **Put it in** (Railway, GitHub or Cloudflare), restart or deploy.
3. **Check** that the feature works with it.
4. **Revoke** the old one.
5. **Watch** usage and errors for a week.

When a key is being misused right now, revoke first and accept the outage.

## One by one

| Credential | Where | What people notice | Remarks |
|---|---|---|---|
| `GOOGLE_AI_API_KEY` | Google Cloud | Nothing | See above |
| `ANTHROPIC_API_KEY`, `RESEND_API_KEY` | Provider's console | Nothing | Two keys can overlap |
| `MONGODB_URI` | Atlas → Database Access | Nothing | Make a second user, switch, delete the first |
| `REDIS_URL` | Host | Counters start again | |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Cloudflare → R2 → API tokens | Nothing | Links to private files made with the old key stop |
| `CLOUDFLARE_API_TOKEN` | Cloudflare → API tokens | Nothing | GitHub secret, for the website's deploy |
| `CLOUDFLARE_AI_TOKEN` | Cloudflare → API tokens | Nothing | |
| `SMTP_PASS` | Email provider | Nothing | |
| `PAYSERA_SIGN_PASSWORD` | Paysera → project | Payments under way | Messages signed with the old one are refused. Change it at a quiet hour and compare the orders after |
| `GOOGLE_CLIENT_SECRET` | Google Cloud → OAuth client | Nothing | Google allows two secrets for a while |
| Apple keys (`APPLE_PRIVATE_KEY_PATH`, `APP_STORE_PRIVATE_KEY`) | Apple Developer, App Store Connect | Nothing | |
| `GOOGLE_PLAY_PRIVATE_KEY` | Google Cloud → service account | Nothing | |
| `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` | **Push subscriptions end** | People have to allow notifications again |
| `JWT_SECRET` | Made by us | Everybody's access token ends; the page renews it | Quiet |
| `JWT_REFRESH_SECRET` | Made by us | **Everybody signs in again** | The way to end all sessions at once |
| `FINGERPRINT_SECRET` | Made by us | Nothing | |
| Railway and GitHub tokens, Slack address | There | Nothing | |

### Do not simply replace these

- **`PASSWORD_PEPPER`**: every password becomes wrong. Only after a leak of the database together with the pepper, and
  with a reset mail to everybody prepared.
- **`ENCRYPTION_KEY`, `FIELD_ENCRYPTION_KEY`**: what was encrypted with the old key can no longer be read. There is no
  tool that encrypts again; one has to be written and tried on a copy first. A new `FIELD_ENCRYPTION_KEY` also makes the
  authenticator apps of all admins useless: they get in with a recovery code, or after
  `npm run admin:reset-two-step`.

## Regularly

Once a year, and when somebody with access leaves: database user, R2, Cloudflare, provider keys, and who has access to
Railway, Atlas, Cloudflare, GitHub, Google Cloud and the app stores.
