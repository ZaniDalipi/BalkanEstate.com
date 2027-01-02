import { safeHttpUrl } from '@/src/shared/utils/externalUrl';

/**
 * The address of an imported listing's original page, if it is safe to link
 * to: only http(s) addresses, so a feed can never inject `javascript:` links.
 */
export const originalListingUrl = (sourceUrl?: string): string | null => safeHttpUrl(sourceUrl);
