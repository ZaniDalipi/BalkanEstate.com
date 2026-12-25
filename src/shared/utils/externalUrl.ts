/** Only http(s) addresses become links: "javascript:" and the like never do. */
export function safeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * The link for an address somebody typed about themselves (a website, a social
 * profile): "agency.com" gets its https://, anything that is not a web page
 * gives `undefined`, so an `<a href={…}>` stays without a target.
 */
export function externalHref(raw: string | null | undefined): string | undefined {
  const typed = raw?.trim();
  if (!typed) return undefined;
  // "name:" not followed by a port number is a scheme, not a host.
  const hasScheme = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(typed);
  return safeHttpUrl(hasScheme ? typed : `https://${typed.replace(/^\/+/, '')}`) ?? undefined;
}

/** Opens a page of another site in a new tab, if the address is a web page at all. */
export function openExternal(raw: string | null | undefined): void {
  const href = externalHref(raw);
  if (href) window.open(href, '_blank', 'noopener,noreferrer');
}
