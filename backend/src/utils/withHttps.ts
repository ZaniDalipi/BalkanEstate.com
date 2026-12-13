/**
 * A typed web address with its scheme filled in: "bank.com/a" →
 * "https://bank.com/a", "//bank.com" → "https://bank.com". An address that
 * already names http(s) is kept; another scheme ("javascript:", "ftp:") is
 * returned as it is, so the caller's http(s) check refuses it.
 */
export function withHttps(raw: string): string {
  const v = raw.trim();
  if (v === '' || /^https?:\/\//i.test(v)) return v;
  if (v.startsWith('//')) return `https:${v}`;
  // "name:" not followed by a port number is a scheme, not a host.
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(v)) return v;
  return `https://${v}`;
}
