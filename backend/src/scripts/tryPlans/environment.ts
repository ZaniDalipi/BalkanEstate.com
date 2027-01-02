import '../../config/loadEnv';

/** Import first. The settings of the test site: its own database, and nothing that reaches anybody. */

export const DATABASE_PORT = 27997;
export const PHOTO_PORT = 5002;
const DATABASE = 'try-plans';
/** Written down here, not read from a setting, so these commands can never open another database. */
export const DATABASE_URL = `mongodb://127.0.0.1:${DATABASE_PORT}/${DATABASE}?replicaSet=try-plans&directConnection=true`;
export const PHOTO_URL = `http://localhost:${PHOTO_PORT}`;

/** Emptied, so that a value in backend/.env does not count either. */
const SWITCHED_OFF = [
  'MONGO_URI', 'REDIS_URL', 'SENTRY_DSN', 'RESEND_API_KEY', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY',
  'PAYSERA_PROJECT_ID', 'PAYSERA_SIGN_PASSWORD', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'GOOGLE_PLAY_CLIENT_EMAIL', 'GOOGLE_PLAY_PRIVATE_KEY',
  'APP_STORE_ISSUER_ID', 'APP_STORE_KEY_ID', 'APP_STORE_PRIVATE_KEY', 'ENABLE_RECONCILIATION', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET', 'MEDIA_MIGRATE_ON_START', 'PASSWORD_PEPPER', 'ADMIN_IP_CHECK', 'COOKIE_DOMAIN', 'CSRF_COOKIE_DOMAIN', 'ADMIN_NOTIFICATION_EMAILS',
];

const SETTINGS: Record<string, string> = {
  NODE_ENV: 'development', PORT: '5001', FRONTEND_URL: 'http://localhost:3000', MONGODB_URI: DATABASE_URL,
  // Only for the test site. They protect nothing.
  JWT_SECRET: 'try-plans-only-jwt-secret-0000000000000000', JWT_REFRESH_SECRET: 'try-plans-only-refresh-secret-000000000000',
  ENCRYPTION_KEY: 'try-plans-only-encryption-key-00', FIELD_ENCRYPTION_KEY: 'try-plans-only-field-key-0000000',
  // Photos go to a small store on this computer, see photoStore.ts
  R2_ACCOUNT_ID: 'try-plans', R2_ACCESS_KEY_ID: 'try-plans', R2_SECRET_ACCESS_KEY: 'try-plans', R2_BUCKET: 'photos', R2_PRIVATE_BUCKET: 'documents',
  R2_ENDPOINT: PHOTO_URL, R2_PUBLIC_URL: PHOTO_URL,
  // Somebody who goes through the whole list signs in and pays often
  RATE_LIMITS: 'general=30000,login=500,payment=500,write=3000,signup=500,code=500,actionMinute=300,actionQuarter=2000,actionHour=5000',
};

for (const name of SWITCHED_OFF) process.env[name] = '';
Object.assign(process.env, SETTINGS);

// Without a key the AI pages say "not available" before they look at anybody's limit. With these the limits can be tried.
// Google AI is never called here, even with a real key in backend/.env: nothing answers at this address.
process.env.GOOGLE_AI_API_KEY = 'try-plans-without-answers';
process.env.GOOGLE_GEMINI_BASE_URL = 'http://127.0.0.1:9';
// Area insights are written by Claude and still answer with a real key.
process.env.ANTHROPIC_API_KEY ||= 'try-plans-without-answers';

// Node's own notes about the site's models would hide what matters in the terminal
process.removeAllListeners('warning');
