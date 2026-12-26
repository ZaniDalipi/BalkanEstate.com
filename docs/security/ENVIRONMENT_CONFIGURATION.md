# Settings and providers

No value is ever written here, in an example file, an issue, a chat or a log. The source of the server's list is
`backend/src/config/environment/variables.ts`; `npm run env:example` (in `backend`) writes `backend/.env.example` from
it, and a test fails when the code reads a setting that is not on it or when this page misses one.

## The rules

- **Server settings** live in Railway (production) or `backend/.env` (your computer). **Website settings** start with
  `VITE_`, live in GitHub's Actions secrets, and **end up in the browser, readable by everybody**.
- The server refuses to start when it finds a `VITE_` copy of a secret, and in production when a needed setting is
  missing or still a placeholder. It names the setting, never the value.
- Development, staging and production have their own database, keys and secrets. A key that leaks from a laptop must
  not open production.
- Make a secret with `openssl rand -base64 48`. Do not reuse one for two settings.
- **`NODE_ENV=production` must be set** on the host. Without it limits, HTTPS, the content policy and strict cookies are off.

## Server

### Server

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `NODE_ENV` | development, staging or production. Protections that are off in development are on elsewhere. |  |  |
| `PORT` | Port to listen on. |  |  |
| `FRONTEND_URL` | Public address of the website; used in links and redirects. |  | in production |
| `BACKEND_URL` | Public address of this API; the payment provider calls it back. |  | in production |
| `API_URL` | Address of the API in generated links. |  |  |
| `APP_URL` | Address of the website in emails. |  |  |
| `PUBLIC_WEB_URL` | Address of the website in share cards and sitemaps. |  |  |
| `FRONTEND_DIST_PATH` | Folder with the built website, when this server delivers it. |  |  |
| `ALLOWED_ORIGINS` | Extra websites that may call the API, comma separated. |  |  |
| `TRUST_PROXY_HOPS` | How many proxies stand in front of the server (1 = the hosting edge). |  |  |
| `RATE_LIMITS` | Other numbers for the limits in infrastructure/rateLimiting/rules.ts, as "login=50,upload=500". |  |  |
| `CSRF_COOKIE_DOMAIN` | Domain of the CSRF cookie when website and API have different hosts. |  |  |
| `DEBUG` | true writes debug lines to the log. |  |  |
| `RELEASE_VERSION` | Release name in error reports. |  |  |
| `GIT_COMMIT` | Commit shown by /health. |  |  |
| `SOURCE_COMMIT` | Commit shown by /health (set by some hosts). |  |  |
| `RENDER_GIT_COMMIT` | Commit shown by /health (set by Render). |  |  |
| `RAILWAY_GIT_COMMIT_SHA` | Commit shown by /health (set by Railway). |  |  |
| `CONTACT_EMAIL` | Contact address sent to map and geocoding services. |  |  |

### Database and cache

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `MONGODB_URI` | MongoDB connection. | yes | always |
| `MONGODB_QUERY_TIMEOUT_MS` | Longest time one database query may run; 30000 when missing, 0 for no limit. |  |  |
| `MONGO_URI` | Older name of MONGODB_URI, read by a few scripts. | yes |  |
| `REDIS_URL` | Shared counters and cache. Needed as soon as more than one instance runs. | yes | advised |

### Sessions and encryption

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `JWT_SECRET` | Signs access tokens. | yes | always, 32+ characters |
| `JWT_REFRESH_SECRET` | Signs refresh tokens; must differ from JWT_SECRET. | yes | always, 32+ characters |
| `ACCESS_TOKEN_EXPIRES_IN` | Life of an access token. |  |  |
| `REFRESH_TOKEN_EXPIRES_IN` | Life of a session without use. |  |  |
| `ENABLE_TOKEN_FINGERPRINT` | Binds tokens to a client (on in production). |  |  |
| `ENCRYPTION_KEY` | Encrypts stored data. | yes | in production, 32+ characters |
| `FIELD_ENCRYPTION_KEY` | Encrypts single database fields. | yes | in production, 32+ characters |
| `PASSWORD_PEPPER` | Added to passwords before hashing. Changing it locks everyone out. | yes | in production, 16+ characters |
| `FINGERPRINT_SECRET` | Hashes client fingerprints. | yes | in production, 16+ characters |
| `AUDIT_SECRET` | Hashes identifiers in statistics. | yes |  |
| `SEARCH_HASH_SALT` | Hashes search terms in statistics. | yes |  |

### Sign-in providers

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | Sign in with Google. |  | advised |
| `GOOGLE_CLIENT_SECRET` | Sign in with Google. | yes | advised |
| `APPLE_CLIENT_ID` | Sign in with Apple. |  |  |
| `APPLE_TEAM_ID` | Sign in with Apple. |  |  |
| `APPLE_KEY_ID` | Sign in with Apple. |  |  |
| `APPLE_PRIVATE_KEY_PATH` | Sign in with Apple: path of the key file. | yes |  |

### Admin access

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `ADMIN_IP_CHECK` | "true" lets only ADMIN_ALLOWED_IPS reach the admin API. Fill that list first. |  |  |
| `ADMIN_ALLOWED_IPS` | Addresses and ranges for ADMIN_IP_CHECK, comma separated. |  |  |
| `ADMIN_ALLOWED_DOMAINS` | Shown in the admin panel only; a Host header proves nothing, so it grants no access. |  |  |
| `DISABLE_ADMIN_VPN_CHECK` | Skips the address check outside production. |  |  |
| `ADMIN_NOTIFICATIONS` | Turns admin alert emails on or off. |  |  |
| `ADMIN_NOTIFICATION_EMAILS` | Who receives admin alerts. |  |  |
| `ADMIN_REPORT_EMAILS` | Who receives the daily report. |  |  |
| `DAILY_REPORT_SCHEDULE` | When the daily report is sent (cron). |  |  |

### Payments

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `PAYSERA_PROJECT_ID` | Paysera project. |  | advised |
| `PAYSERA_SIGN_PASSWORD` | Checks that a payment message is really from Paysera. | yes | advised |
| `GOOGLE_PLAY_CLIENT_EMAIL` | Google Play service account. |  |  |
| `GOOGLE_PLAY_PRIVATE_KEY` | Google Play service account. | yes |  |
| `GOOGLE_PLAY_PACKAGE_NAME` | Android app id. |  |  |
| `GOOGLE_PLAY_PUBSUB_AUDIENCE` | Audience of the Pub/Sub push subscription; without it Google Play messages are refused. |  |  |
| `GOOGLE_PLAY_PUBSUB_SERVICE_ACCOUNT` | Service account the push subscription signs in as. |  |  |
| `APP_STORE_ISSUER_ID` | App Store Server API. |  |  |
| `APP_STORE_KEY_ID` | App Store Server API. |  |  |
| `APP_STORE_PRIVATE_KEY` | App Store Server API. | yes |  |
| `APP_STORE_BUNDLE_ID` | iOS app id. |  |  |
| `APP_STORE_ENVIRONMENT` | sandbox or production. |  |  |
| `APP_STORE_ROOT_FINGERPRINT` | SHA-256 of another Apple root certificate, only when Apple replaces G3. |  |  |
| `ENABLE_RECONCILIATION` | true compares store subscriptions with ours on a schedule. |  |  |
| `STRIPE_SECRET_KEY` | Not used by any route (older code). | yes |  |
| `STRIPE_WEBHOOK_SECRET` | Not used by any route (older code). | yes |  |

### AI

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | Text features: insights, valuations, listing creator. | yes | advised |
| `ANTHROPIC_BASE_URL` | Other address for the Anthropic API. |  |  |
| `CLAUDE_TEXT_MODEL` | Text model. |  |  |
| `CLAUDE_MONTHLY_BUDGET_USD` | Monthly ceiling for text AI, in US dollars. |  |  |
| `GOOGLE_AI_API_KEY` | Google AI: search assistant, search names, valuations, room styler. Server side only. | yes | advised |
| `GEMINI_API_KEY` | Older name of GOOGLE_AI_API_KEY; read when that one is missing. | yes |  |
| `GEMINI_TEXT_MODEL` | Text model asked first. |  |  |
| `GEMINI_IMAGE_MODEL` | Image model asked first. |  |  |
| `GEMINI_DAILY_TEXT_CALLS` | Most Google text calls a day; an account gets a tenth. 0 switches them off. |  |  |
| `GEMINI_DAILY_IMAGE_CALLS` | Most room restyles a day; an account gets a tenth. 0 switches them off. |  |  |
| `CLOUDFLARE_ACCOUNT_ID` | Workers AI for the room styler. |  |  |
| `CLOUDFLARE_AI_TOKEN` | Workers AI for the room styler. | yes |  |
| `CLOUDFLARE_IMAGE_MODEL` | Image model. |  |  |
| `ROOM_STYLER_PROVIDER` | Which image provider the room styler uses. |  |  |

### Files

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `R2_ACCOUNT_ID` | Cloudflare R2. |  | in production |
| `R2_ACCESS_KEY_ID` | Cloudflare R2. | yes | in production |
| `R2_SECRET_ACCESS_KEY` | Cloudflare R2. | yes | in production |
| `R2_BUCKET` | Bucket for public photos. |  | in production |
| `R2_PRIVATE_BUCKET` | Bucket for licences, documents and invoices. |  | advised |
| `R2_PUBLIC_URL` | Public address of the photo bucket. |  | in production |
| `IMAGE_PROXY_CACHE_DIR` | Folder for resized feed photos. |  |  |
| `ALLOW_EXTERNAL_IMAGE_REHOST` | true copies feed photos to our storage. |  |  |
| `CLOUDINARY_CLOUD_NAME` | Only for the one-time move to R2. |  |  |
| `CLOUDINARY_API_KEY` | Only for the one-time move to R2. | yes |  |
| `CLOUDINARY_API_SECRET` | Only for the one-time move to R2. | yes |  |
| `MEDIA_MIGRATE_ON_START` | true starts the move to R2 once. |  |  |
| `MEDIA_MIGRATE_START_DELAY_MS` | Pause before the move starts. |  |  |
| `MEDIA_MIGRATE_THROTTLE_MS` | Pause between two photos of the move. |  |  |
| `PLAYWRIGHT_CHROMIUM_PATH` | Browser used to read feeds. |  |  |

### Email and push

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `RESEND_API_KEY` | Sends email. | yes | in production |
| `SMTP_HOST` | Email server, instead of Resend. |  |  |
| `SMTP_PORT` | Email server. |  |  |
| `SMTP_SECURE` | Email server. |  |  |
| `SMTP_USER` | Email server. |  |  |
| `SMTP_PASS` | Email server. | yes |  |
| `EMAIL_FROM_ALERTS` | Sender of alerts. |  |  |
| `EMAIL_FROM_INQUIRIES` | Sender of inquiries. |  |  |
| `EMAIL_FROM_NOREPLY` | Sender of account emails. |  |  |
| `EMAIL_FROM_SUPPORT` | Sender of support emails. |  |  |
| `EMAIL_SEND_INTERVAL_MS` | Pause between two alert emails that wait in a row, in milliseconds. |  |  |
| `EXTERNAL_SELLER_EMAIL` | Account that owns imported listings. |  |  |
| `VAPID_PUBLIC_KEY` | Web push; public by design. |  |  |
| `VAPID_PRIVATE_KEY` | Web push. | yes |  |
| `VAPID_SUBJECT` | Web push contact. |  |  |

### Maps and places

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `FIRMS_MAP_KEY` | NASA fire map, used by our proxy. | yes |  |
| `OWM_API_KEY` | Weather tiles, used by our proxy. | yes |  |
| `OPEN_METEO_API_KEY` | Air quality. | yes |  |
| `UNSPLASH_ACCESS_KEY` | City photos. | yes |  |
| `OPENFREEMAP_TILEJSON` | Other address for map tiles. |  |  |
| `OVERPASS_URL` | Other address for places of interest. |  |  |
| `ROUTING_BASE_URL` | Other address for travel routes. |  |  |
| `TERRAIN_TILES_URL` | Other address for elevation tiles. |  |  |
| `SURROUNDINGS_WARM_DAILY_CAP` | How many neighbourhoods are prepared a day. |  |  |
| `SURROUNDINGS_WARM_INTERVAL_MS` | Pause between two of them. |  |  |
| `VALUATION_V2_ENABLED` | Markets with the new valuation. |  |  |

### City digest

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `CITY_DIGEST_HISTORY_LOOKBACK_DAYS` | Tuning of the market digest email. |  |  |
| `CITY_DIGEST_MAX_CITIES` | Tuning of the market digest email. |  |  |
| `CITY_DIGEST_MAX_CREDIBLE_CHANGE_PCT` | Tuning of the market digest email. |  |  |
| `CITY_DIGEST_MAX_RECIPIENTS` | Tuning of the market digest email. |  |  |
| `CITY_DIGEST_MIN_CHANGE_PCT` | Tuning of the market digest email. |  |  |
| `CITY_DIGEST_MONTHLY_MIN_INTERVAL_DAYS` | Tuning of the market digest email. |  |  |
| `CITY_DIGEST_RECIPIENT_BATCH_SIZE` | Tuning of the market digest email. |  |  |
| `CITY_DIGEST_SIGNIFICANT_CHANGE_PCT` | Tuning of the market digest email. |  |  |
| `CITY_DIGEST_SNAPSHOT_RETENTION_DAYS` | Tuning of the market digest email. |  |  |
| `CITY_DIGEST_SOURCE_MIN_INTERVAL_DAYS` | Tuning of the market digest email. |  |  |

### Monitoring

| Name | Purpose | Secret | Needed |
|---|---|---|---|
| `SENTRY_DSN` | Error reports. |  | advised |
| `SENTRY_DEV_ENABLED` | Sends error reports from development too. |  |  |
`JWT_REFRESH_SECRET` must differ from `JWT_SECRET`. What happens when one of these is changed is in
[CREDENTIAL_ROTATION.md](CREDENTIAL_ROTATION.md).

## Website (public)

| Name | Purpose | Restrict at the provider |
|---|---|---|
| `VITE_API_URL`, `VITE_WS_URL`, `VITE_MEDIA_CDN_URL` | Our own addresses | – |
| `VITE_ENVIRONMENT`, `VITE_APP_VERSION`, `VITE_RELEASE_VERSION` | Shown in error reports | – |
| `VITE_GOOGLE_MAPS_KEY`, `VITE_GOOGLE_MAPS_MAP_ID` | Map and place search | Websites and APIs, see below |
| `VITE_CARTO_API_KEY`, `VITE_STADIA_API_KEY`, `VITE_MAP_KEYLESS_PROVIDER` | Other map styles | Our websites only |
| `VITE_SENTRY_DSN`, `VITE_SENTRY_DEV_ENABLED` | Error reports | Allowed domains, spike protection |
| `VITE_GA_ID`, `VITE_FB_PIXEL_ID`, `VITE_CLARITY_PROJECT_ID` | Measuring | – |
| `VITE_ADSENSE_…` | Advertising | Allowed sites |

## GitHub Actions

The website's values above, and `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `SLACK_WEBHOOK_URL`. Put the
production ones into the *production* environment and ask for a review before it deploys. The workflows' own token only
reads the code.

## Google Cloud

| | Browser key (maps) | Server key (Gemini) |
|---|---|---|
| Setting | `VITE_GOOGLE_MAPS_KEY` | `GOOGLE_AI_API_KEY` |
| Seen by | Everybody | The server only |
| Project | Maps project | Its own project |
| Application restriction | Websites: `https://balkanestateai.com/*`, `https://www.balkanestateai.com/*`, and the preview address if it is used | IP address where the host offers a fixed one |
| API restriction | Maps JavaScript API, Places API, and nothing else | Generative Language API, and nothing else |
| Limits | Quota per day and per minute, budget alert | Quota per day, budget alert |

**One key must never serve both.** A Maps key is public; if the Generative Language API is allowed on it, anybody can
use Gemini on our bill. For local work make a third key for `http://localhost:3000/*`.

Sign in with Google: only our exact origins and `<BACKEND_URL>/api/auth/google/callback`. Google Play messages: a push
subscription with authentication and its own service account that has no other role.

## Cloudflare

- **SSL/TLS**: *Full (strict)*, *Always Use HTTPS*, TLS 1.2 or newer.
- **Cache**: a rule that bypasses `/api/*` and `/socket.io/*`. No "cache everything" over the API's address. Built
  files (`/assets/*`) may be cached for a year; `index.html` and `sw.js` not.
- **Webhooks**: `/api/payments/paysera/webhook` and `/api/webhooks/*` must reach the server without a challenge.
- **WAF**: managed rules on; an extra limit on `/api/auth/*` is a good second layer.
- **R2**: the private bucket without public access and without an `r2.dev` address; the server's token for these two
  buckets only, read and write of objects.
- **Pages token** for GitHub: *Cloudflare Pages: Edit* for this account, nothing else.
- If the API is behind Cloudflare, the hosting address should not be public as well, or limits can be walked around.

## Railway

- `NODE_ENV=production`, the settings above, a health check on `/health`.
- `TRUST_PROXY_HOPS` is the number of proxies in front of the server: 1 for Railway alone. Cloudflare in front needs no
  change; its visitors are recognised by its own addresses.
- `REDIS_URL` as soon as there are two instances, better before.
- Who may see the variables: only who needs to. No secret in build arguments.

## MongoDB

See [DATABASE_QUERY_SAFETY.md](DATABASE_QUERY_SAFETY.md#the-database-itself).
