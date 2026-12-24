/**
 * Escape HTML special characters to prevent XSS attacks
 */
export function escapeHtml(unsafe: string | undefined | null): string {
  if (unsafe == null) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Validate email address format
 */
export function isValidEmail(email: string): boolean {
  // Handle "Display Name <email>" format by extracting the bare email
  const bracketMatch = email.match(/<([^>]+)>/);
  const bareEmail = bracketMatch ? bracketMatch[1].trim() : email.trim();

  // RFC 5322 compliant email regex
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(bareEmail) && bareEmail.length <= 254;
}

/**
 * Validate and sanitize URL - only allow http/https protocols
 */
export function sanitizeUrl(url: string | undefined | null): string {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    // Only allow http and https protocols
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return url;
  } catch {
    return '';
  }
}

/**
 * Sanitize URL for use in HTML attributes (escape special chars and validate protocol)
 */
export function sanitizeUrlForHtml(url: string | undefined | null): string {
  const sanitized = sanitizeUrl(url);
  return escapeHtml(sanitized);
}
