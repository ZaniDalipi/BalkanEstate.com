/**
 * Every environment variable the server reads: what it is for, whether it is a
 * secret, and when it must be set. Startup validation, `backend/.env.example`
 * and docs/security/ENVIRONMENT_CONFIGURATION.md follow this list, and a test
 * fails when the code reads a variable that is not here. No values, ever.
 */
export interface EnvVariable {
  name: string;
  group: string;
  purpose: string;
  secret?: true;
  /** `always`: the server cannot work without it. `production`: refused at startup there. `advised`: a warning. */
  required?: 'always' | 'production' | 'advised';
  /** Shorter secrets are reported (a warning, so a deploy never stops on it). */
  minLength?: number;
  format?: RegExp;
}

const group = (name: string, variables: Array<Omit<EnvVariable, 'group'>>): EnvVariable[] => variables.map((v) => ({ ...v, group: name }));
const GEMINI_MODEL = /^gemini-[\w.-]{1,60}$/;
const HTTP_URL = /^https?:\/\/\S+$/;
const WHOLE = /^\d+$/;
const DURATION = /^\d+[smhd]$/;

export const ENV_VARIABLES: readonly EnvVariable[] = [
  ...group('Server', [
    { name: 'NODE_ENV', purpose: 'development, staging or production. Protections that are off in development are on elsewhere.' },
    { name: 'PORT', purpose: 'Port to listen on.', format: WHOLE },
    { name: 'FRONTEND_URL', purpose: 'Public address of the website; used in links and redirects.', required: 'production', format: HTTP_URL },
    { name: 'BACKEND_URL', purpose: 'Public address of this API; the payment provider calls it back.', required: 'production', format: HTTP_URL },
    { name: 'API_URL', purpose: 'Address of the API in generated links.' },
    { name: 'APP_URL', purpose: 'Address of the website in emails.' },
    { name: 'PUBLIC_WEB_URL', purpose: 'Address of the website in share cards and sitemaps.' },
    { name: 'FRONTEND_DIST_PATH', purpose: 'Folder with the built website, when this server delivers it.' },
    { name: 'ALLOWED_ORIGINS', purpose: 'Extra websites that may call the API, comma separated.' },
    { name: 'TRUST_PROXY_HOPS', purpose: 'How many proxies stand in front of the server (1 = the hosting edge).', format: /^[0-5]$/ },
    { name: 'RATE_LIMITS', purpose: 'Other numbers for the limits in infrastructure/rateLimiting/rules.ts, as "login=50,upload=500".', format: /^\w+=\d+(,\w+=\d+)*$/ },
    { name: 'CSRF_COOKIE_DOMAIN', purpose: 'Domain of the CSRF cookie when website and API have different hosts.' },
    { name: 'DEBUG', purpose: 'true writes debug lines to the log.' },
    { name: 'RELEASE_VERSION', purpose: 'Release name in error reports.' },
    { name: 'GIT_COMMIT', purpose: 'Commit shown by /health.' },
    { name: 'SOURCE_COMMIT', purpose: 'Commit shown by /health (set by some hosts).' },
    { name: 'RENDER_GIT_COMMIT', purpose: 'Commit shown by /health (set by Render).' },
    { name: 'RAILWAY_GIT_COMMIT_SHA', purpose: 'Commit shown by /health (set by Railway).' },
    { name: 'CONTACT_EMAIL', purpose: 'Contact address sent to map and geocoding services.' },
  ]),
  ...group('Database and cache', [
    { name: 'MONGODB_URI', purpose: 'MongoDB connection.', secret: true, required: 'always', format: /^mongodb(\+srv)?:\/\// },
    { name: 'MONGODB_QUERY_TIMEOUT_MS', purpose: 'Longest time one database query may run; 30000 when missing, 0 for no limit.', format: /^\d+$/ },
    { name: 'MONGO_URI', purpose: 'Older name of MONGODB_URI, read by a few scripts.', secret: true },
    { name: 'REDIS_URL', purpose: 'Shared counters and cache. Needed as soon as more than one instance runs.', secret: true, required: 'advised', format: /^rediss?:\/\// },
  ]),
  ...group('Sessions and encryption', [
    { name: 'JWT_SECRET', purpose: 'Signs access tokens.', secret: true, required: 'always', minLength: 32 },
    { name: 'JWT_REFRESH_SECRET', purpose: 'Signs refresh tokens; must differ from JWT_SECRET.', secret: true, required: 'always', minLength: 32 },
    { name: 'ACCESS_TOKEN_EXPIRES_IN', purpose: 'Life of an access token.', format: DURATION },
    { name: 'REFRESH_TOKEN_EXPIRES_IN', purpose: 'Life of a session without use.', format: DURATION },
    { name: 'ENABLE_TOKEN_FINGERPRINT', purpose: 'Binds tokens to a client (on in production).' },
    { name: 'ENCRYPTION_KEY', purpose: 'Encrypts stored data.', secret: true, required: 'production', minLength: 32 },
    { name: 'FIELD_ENCRYPTION_KEY', purpose: 'Encrypts single database fields.', secret: true, required: 'production', minLength: 32 },
    { name: 'PASSWORD_PEPPER', purpose: 'Added to passwords before hashing. Changing it locks everyone out.', secret: true, required: 'production', minLength: 16 },
    { name: 'FINGERPRINT_SECRET', purpose: 'Hashes client fingerprints.', secret: true, required: 'production', minLength: 16 },
    { name: 'AUDIT_SECRET', purpose: 'Hashes identifiers in statistics.', secret: true },
    { name: 'SEARCH_HASH_SALT', purpose: 'Hashes search terms in statistics.', secret: true },
  ]),
  ...group('Sign-in providers', [
    { name: 'GOOGLE_CLIENT_ID', purpose: 'Sign in with Google.', required: 'advised' },
    { name: 'GOOGLE_CLIENT_SECRET', purpose: 'Sign in with Google.', secret: true, required: 'advised' },
    { name: 'APPLE_CLIENT_ID', purpose: 'Sign in with Apple.' },
    { name: 'APPLE_TEAM_ID', purpose: 'Sign in with Apple.' },
    { name: 'APPLE_KEY_ID', purpose: 'Sign in with Apple.' },
    { name: 'APPLE_PRIVATE_KEY_PATH', purpose: 'Sign in with Apple: path of the key file.', secret: true },
  ]),
  ...group('Admin access', [
    { name: 'ADMIN_IP_CHECK', purpose: '"true" lets only ADMIN_ALLOWED_IPS reach the admin API. Fill that list first.' },
    { name: 'ADMIN_ALLOWED_IPS', purpose: 'Addresses and ranges for ADMIN_IP_CHECK, comma separated.' },
    { name: 'ADMIN_ALLOWED_DOMAINS', purpose: 'Shown in the admin panel only; a Host header proves nothing, so it grants no access.' },
    { name: 'DISABLE_ADMIN_VPN_CHECK', purpose: 'Skips the address check outside production.' },
    { name: 'ADMIN_NOTIFICATIONS', purpose: 'Turns admin alert emails on or off.' },
    { name: 'ADMIN_NOTIFICATION_EMAILS', purpose: 'Who receives admin alerts.' },
    { name: 'ADMIN_REPORT_EMAILS', purpose: 'Who receives the daily report.' },
    { name: 'DAILY_REPORT_SCHEDULE', purpose: 'When the daily report is sent (cron).' },
  ]),
  ...group('Payments', [
    { name: 'PAYSERA_PROJECT_ID', purpose: 'Paysera project.', required: 'advised', format: WHOLE },
    { name: 'PAYSERA_SIGN_PASSWORD', purpose: 'Checks that a payment message is really from Paysera.', secret: true, required: 'advised' },
    { name: 'GOOGLE_PLAY_CLIENT_EMAIL', purpose: 'Google Play service account.' },
    { name: 'GOOGLE_PLAY_PRIVATE_KEY', purpose: 'Google Play service account.', secret: true },
    { name: 'GOOGLE_PLAY_PACKAGE_NAME', purpose: 'Android app id.' },
    { name: 'GOOGLE_PLAY_PUBSUB_AUDIENCE', purpose: 'Audience of the Pub/Sub push subscription; without it Google Play messages are refused.' },
    { name: 'GOOGLE_PLAY_PUBSUB_SERVICE_ACCOUNT', purpose: 'Service account the push subscription signs in as.' },
    { name: 'APP_STORE_ISSUER_ID', purpose: 'App Store Server API.' },
    { name: 'APP_STORE_KEY_ID', purpose: 'App Store Server API.' },
    { name: 'APP_STORE_PRIVATE_KEY', purpose: 'App Store Server API.', secret: true },
    { name: 'APP_STORE_BUNDLE_ID', purpose: 'iOS app id.' },
    { name: 'APP_STORE_ENVIRONMENT', purpose: 'sandbox or production.', format: /^(sandbox|production)$/ },
    { name: 'APP_STORE_ROOT_FINGERPRINT', purpose: 'SHA-256 of another Apple root certificate, only when Apple replaces G3.' },
    { name: 'ENABLE_RECONCILIATION', purpose: 'true compares store subscriptions with ours on a schedule.' },
    { name: 'STRIPE_SECRET_KEY', purpose: 'Not used by any route (older code).', secret: true },
    { name: 'STRIPE_WEBHOOK_SECRET', purpose: 'Not used by any route (older code).', secret: true },
  ]),
  ...group('AI', [
    { name: 'ANTHROPIC_API_KEY', purpose: 'Text features: insights, valuations, listing creator.', secret: true, required: 'advised' },
    { name: 'ANTHROPIC_BASE_URL', purpose: 'Other address for the Anthropic API.' },
    { name: 'CLAUDE_TEXT_MODEL', purpose: 'Text model.' },
    { name: 'CLAUDE_MONTHLY_BUDGET_USD', purpose: 'Monthly ceiling for text AI, in US dollars.', format: /^\d+(\.\d+)?$/ },
    { name: 'GOOGLE_AI_API_KEY', purpose: 'Google AI: search assistant, search names, valuations, room styler. Server side only.', secret: true, required: 'advised' },
    { name: 'GEMINI_API_KEY', purpose: 'Older name of GOOGLE_AI_API_KEY; read when that one is missing.', secret: true },
    { name: 'GEMINI_TEXT_MODEL', purpose: 'Text model asked first.', format: GEMINI_MODEL },
    { name: 'GEMINI_IMAGE_MODEL', purpose: 'Image model asked first.', format: GEMINI_MODEL },
    { name: 'GEMINI_DAILY_TEXT_CALLS', purpose: 'Most Google text calls a day; an account gets a tenth. 0 switches them off.', format: /^\d+$/ },
    { name: 'GEMINI_DAILY_IMAGE_CALLS', purpose: 'Most room restyles a day; an account gets a tenth. 0 switches them off.', format: /^\d+$/ },
    { name: 'CLOUDFLARE_ACCOUNT_ID', purpose: 'Workers AI for the room styler.' },
    { name: 'CLOUDFLARE_AI_TOKEN', purpose: 'Workers AI for the room styler.', secret: true },
    { name: 'CLOUDFLARE_IMAGE_MODEL', purpose: 'Image model.' },
    { name: 'ROOM_STYLER_PROVIDER', purpose: 'Which image provider the room styler uses.' },
  ]),
  ...group('Files', [
    { name: 'R2_ACCOUNT_ID', purpose: 'Cloudflare R2.', required: 'production' },
    { name: 'R2_ACCESS_KEY_ID', purpose: 'Cloudflare R2.', secret: true, required: 'production' },
    { name: 'R2_SECRET_ACCESS_KEY', purpose: 'Cloudflare R2.', secret: true, required: 'production' },
    { name: 'R2_BUCKET', purpose: 'Bucket for public photos.', required: 'production' },
    { name: 'R2_PRIVATE_BUCKET', purpose: 'Bucket for licences, documents and invoices.', required: 'advised' },
    { name: 'R2_PUBLIC_URL', purpose: 'Public address of the photo bucket.', required: 'production', format: HTTP_URL },
    { name: 'IMAGE_PROXY_CACHE_DIR', purpose: 'Folder for resized feed photos.' },
    { name: 'ALLOW_EXTERNAL_IMAGE_REHOST', purpose: 'true copies feed photos to our storage.' },
    { name: 'CLOUDINARY_CLOUD_NAME', purpose: 'Only for the one-time move to R2.' },
    { name: 'CLOUDINARY_API_KEY', purpose: 'Only for the one-time move to R2.', secret: true },
    { name: 'CLOUDINARY_API_SECRET', purpose: 'Only for the one-time move to R2.', secret: true },
    { name: 'MEDIA_MIGRATE_ON_START', purpose: 'true starts the move to R2 once.' },
    { name: 'MEDIA_MIGRATE_START_DELAY_MS', purpose: 'Pause before the move starts.', format: WHOLE },
    { name: 'MEDIA_MIGRATE_THROTTLE_MS', purpose: 'Pause between two photos of the move.', format: WHOLE },
    { name: 'PLAYWRIGHT_CHROMIUM_PATH', purpose: 'Browser used to read feeds.' },
  ]),
  ...group('Email and push', [
    { name: 'RESEND_API_KEY', purpose: 'Sends email.', secret: true, required: 'production' },
    { name: 'SMTP_HOST', purpose: 'Email server, instead of Resend.' },
    { name: 'SMTP_PORT', purpose: 'Email server.', format: WHOLE },
    { name: 'SMTP_SECURE', purpose: 'Email server.' },
    { name: 'SMTP_USER', purpose: 'Email server.' },
    { name: 'SMTP_PASS', purpose: 'Email server.', secret: true },
    { name: 'EMAIL_FROM_ALERTS', purpose: 'Sender of alerts.' },
    { name: 'EMAIL_FROM_INQUIRIES', purpose: 'Sender of inquiries.' },
    { name: 'EMAIL_FROM_NOREPLY', purpose: 'Sender of account emails.' },
    { name: 'EMAIL_FROM_SUPPORT', purpose: 'Sender of support emails.' },
    { name: 'EMAIL_SEND_INTERVAL_MS', purpose: 'Pause between two alert emails that wait in a row, in milliseconds.', format: WHOLE },
    { name: 'EXTERNAL_SELLER_EMAIL', purpose: 'Account that owns imported listings.' },
    { name: 'VAPID_PUBLIC_KEY', purpose: 'Web push; public by design.' },
    { name: 'VAPID_PRIVATE_KEY', purpose: 'Web push.', secret: true },
    { name: 'VAPID_SUBJECT', purpose: 'Web push contact.' },
  ]),
  ...group('Maps and places', [
    { name: 'FIRMS_MAP_KEY', purpose: 'NASA fire map, used by our proxy.', secret: true },
    { name: 'OWM_API_KEY', purpose: 'Weather tiles, used by our proxy.', secret: true },
    { name: 'OPEN_METEO_API_KEY', purpose: 'Air quality.', secret: true },
    { name: 'UNSPLASH_ACCESS_KEY', purpose: 'City photos.', secret: true },
    { name: 'OPENFREEMAP_TILEJSON', purpose: 'Other address for map tiles.' },
    { name: 'OVERPASS_URL', purpose: 'Other address for places of interest.' },
    { name: 'ROUTING_BASE_URL', purpose: 'Other address for travel routes.' },
    { name: 'TERRAIN_TILES_URL', purpose: 'Other address for elevation tiles.' },
    { name: 'SURROUNDINGS_WARM_DAILY_CAP', purpose: 'How many neighbourhoods are prepared a day.', format: WHOLE },
    { name: 'SURROUNDINGS_WARM_INTERVAL_MS', purpose: 'Pause between two of them.', format: WHOLE },
    { name: 'VALUATION_V2_ENABLED', purpose: 'Markets with the new valuation.' },
  ]),
  ...group('City digest', [
    'HISTORY_LOOKBACK_DAYS', 'MAX_CITIES', 'MAX_CREDIBLE_CHANGE_PCT', 'MAX_RECIPIENTS', 'MIN_CHANGE_PCT', 'MONTHLY_MIN_INTERVAL_DAYS',
    'RECIPIENT_BATCH_SIZE', 'SIGNIFICANT_CHANGE_PCT', 'SNAPSHOT_RETENTION_DAYS', 'SOURCE_MIN_INTERVAL_DAYS',
  ].map((name) => ({ name: `CITY_DIGEST_${name}`, purpose: 'Tuning of the market digest email.', format: /^\d+(\.\d+)?$/ }))),
  ...group('Monitoring', [
    { name: 'SENTRY_DSN', purpose: 'Error reports.', required: 'advised' },
    { name: 'SENTRY_DEV_ENABLED', purpose: 'Sends error reports from development too.' },
  ]),
];
