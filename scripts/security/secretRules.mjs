/** What a leaked credential looks like. Used on every commit and in CI; finds nothing out about the value itself. */

export const SECRET_RULES = [
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Private key', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----(?:\s*$|\s*(?:\\n)?[A-Za-z0-9+/=]{20,})/],
  ['Stripe secret key', /\b[sr]k_live_[0-9A-Za-z]{16,}\b/],
  ['Stripe webhook secret', /\bwhsec_[0-9A-Za-z]{24,}\b/],
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['GitHub token', /\b(?:gh[pousr]_[0-9A-Za-z]{36,}|github_pat_[0-9A-Za-z_]{40,})\b/],
  ['Slack token or webhook', /\bxox[abprs]-[0-9A-Za-z-]{20,}|hooks\.slack\.com\/services\/T[0-9A-Z]+\/B[0-9A-Z]+\/[0-9A-Za-z]{20,}/],
  ['Anthropic or OpenAI key', /\bsk-(?:ant-|proj-)?[0-9A-Za-z_-]{32,}\b/],
  ['Resend key', /\bre_[0-9A-Za-z]{6,}_[0-9A-Za-z]{16,}\b/],
  ['Sentry token', /\bsntry[su]_[0-9A-Za-z_=+/-]{30,}/],
  ['Database address with a password', /\b(?:mongodb(?:\+srv)?|rediss?|postgres(?:ql)?):\/\/[^\s:@/'"`<>${}]+:([^\s@'"`<>${}]{6,})@(?![\w.-]*\.(?:example|test)\b)/],
  ['Secret in a setting', /\b[A-Z0-9_]*(?:SECRET|PASSWORD|PRIVATE_KEY|API_KEY|ACCESS_KEY|AUTH_TOKEN|API_TOKEN|PEPPER)[A-Z0-9_]*\s*[=:]\s*['"]?([0-9A-Za-z+/=_-]{24,})['"]?\s*$/],
];

/** Values that are plainly not real: examples, words, one repeated character. */
const PLACEHOLDER = /example|placeholder|change|your|test|fixture|dummy|sample|secret|password|localhost|xxxx|1234|(.)\1{7,}/i;
const RANDOM = /[0-9]/;

/** A comment on the line that says why it is not a secret. */
export const ALLOW_COMMENT = 'secret-scan: allow';

/** The kinds of secrets in a text, by line. The values are never returned. */
export const findSecrets = (text) => {
  const found = [];
  text.split('\n').forEach((line, index) => {
    if (line.includes(ALLOW_COMMENT)) return;
    for (const [kind, pattern] of SECRET_RULES) {
      const match = pattern.exec(line);
      const value = match?.[1];
      if (!match || (value !== undefined && (PLACEHOLDER.test(value) || !RANDOM.test(value)))) continue;
      found.push({ line: index + 1, kind });
      break;
    }
  });
  return found;
};

const SECRET_FILE = /(^|\/)(\.env(\..+)?|id_(rsa|ed25519|ecdsa)|.+\.(pem|p8|p12|pfx|jks|keystore)|service-?account.*\.json|secrets-.*\.txt)$/i;

/** Files that should not be in Git at all, whatever is in them. */
export const isSecretFile = (path) => SECRET_FILE.test(path) && !path.endsWith('.example');
