/**
 * The address of an imported listing's original page, if it is safe to link
 * to: only http(s) addresses, so a feed can never inject `javascript:` links.
 */
export function originalListingUrl(sourceUrl?: string): string | null {
  if (!sourceUrl) return null;
  try {
    const url = new URL(sourceUrl);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}
