/**
 * Keeps secrets out of logs, error reports and audit records.
 *
 * One place decides what counts as a secret, shared by the logger, Sentry and
 * the security event log. Pure functions: nothing here reads the environment.
 */

const REDACTED = '[REDACTED]';
const MAX_DEPTH = 8;

/** Object keys whose value is never written out, whatever it holds. Compared without case, "-" or "_". */
const SENSITIVE_KEY_PARTS = [
  'password', 'passwd', 'passphrase', 'pepper', 'token', 'secret', 'apikey', 'accesskey', 'privatekey',
  'authorization', 'cookie', 'credential', 'signature', 'otp', 'cardnumber', 'cvv', 'cvc', 'iban',
];
const SENSITIVE_KEYS = new Set(['ss1', 'ss2', 'dsn', 'pin', 'jwt', 'csrf', 'signedpayload', 'verificationcode', 'resetcode']);

export const isSensitiveKey = (key: string): boolean => {
  const plain = key.toLowerCase().replace(/[-_\s]/g, '');
  return SENSITIVE_KEYS.has(plain) || SENSITIVE_KEY_PARTS.some((part) => plain.includes(part));
};

/** Shapes of secrets that may stand anywhere in a text: error messages, URLs, provider answers. */
const SECRET_SHAPES: RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g, // JWT
  /\bAIza[0-9A-Za-z_-]{20,}/g, // Google
  /\bsk-[A-Za-z0-9_-]{16,}/g, // Anthropic and others
  /\b(?:sk|rk|pk|whsec)_(?:live_|test_)?[A-Za-z0-9]{16,}/g, // Stripe
  /\bre_[A-Za-z0-9_]{16,}/g, // Resend
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, // AWS-style access key
  /\bgh[pousr]_[A-Za-z0-9]{20,}/g, // GitHub
  /password["']?\s*[:=]\s*["']?[^"'\s,}]+/gi,
  /token["']?\s*[:=]\s*["']?[^"'\s,}]+/gi,
  /secret["']?\s*[:=]\s*["']?[^"'\s,}]+/gi,
  /api[_-]?key["']?\s*[:=]\s*["']?[^"'\s,}]+/gi,
  /authorization["']?\s*[:=]\s*["']?[^"'\s,}]+/gi,
  /bearer\s+[a-zA-Z0-9._-]+/gi,
];
/** `scheme://user:pass@host` keeps its scheme and host. */
const URL_CREDENTIALS = /\b([a-z][a-z0-9+.-]*:\/\/)[^\s/@]+@/gi;
/** `?key=…`, `&sig=…` keep their name. */
const URL_SECRET_PARAM = /([?&](?:key|code|state|sig|signature|token|access_token|refresh_token|id_token|appid|api_?key|ss1|ss2|data)=)[^&\s"'<>]+/gi;

export const redactText = (text: string): string => {
  let result = text.replace(URL_CREDENTIALS, `$1${REDACTED}@`).replace(URL_SECRET_PARAM, `$1${REDACTED}`);
  for (const shape of SECRET_SHAPES) result = result.replace(shape, REDACTED);
  return result;
};

const redactInner = (value: unknown, depth: number, seen: WeakSet<object>): unknown => {
  if (typeof value === 'string') return redactText(value);
  if (value === null || typeof value !== 'object') return value;
  if (depth >= MAX_DEPTH) return '[TRUNCATED]';
  if (seen.has(value)) return '[CIRCULAR]';
  seen.add(value);

  if (value instanceof Error) return { name: value.name, message: redactText(value.message) };
  if (Array.isArray(value)) return value.map((item) => redactInner(item, depth + 1, seen));
  // Dates, ObjectIds, documents: as they would be written to JSON.
  const { toJSON } = value as { toJSON?: unknown };
  if (typeof toJSON === 'function') return redactInner(toJSON.call(value), depth + 1, seen);

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, isSensitiveKey(key) ? REDACTED : redactInner(item, depth + 1, seen)]),
  );
};

/** A copy that is safe to write out. Never changes the value it is given. */
export const redact = (value: unknown): unknown => redactInner(value, 0, new WeakSet());
