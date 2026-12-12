/** Feed-settings problems the server names by code (backend adapterConfig.ts). */
export const FEED_CONFIG_ERROR_CODES = [
  'notAnObject', 'missingEndpoint', 'invalidUrl', 'missingFeedUrl', 'missingSource',
  'invalidInlineJson', 'missingIndexUrl', 'missingSelectors', 'missingListingUrls',
] as const;

export type FeedConfigErrorCode = (typeof FEED_CONFIG_ERROR_CODES)[number];

/** Fetch failures the server names by code: shown in the user's language. */
export const FEED_FETCH_ERROR_CODES = ['siteBlocksBots'] as const;

const FETCH_ERROR_DEFAULTS: Record<(typeof FEED_FETCH_ERROR_CODES)[number], string> = {
  siteBlocksBots:
    'This site answers its listing pages with a bot check ("verify you are human"), so they can\'t be read automatically. Ask the site for an XML or JSON export of your listings and add that as the feed.',
};

const isFetchCode = (code: unknown): code is (typeof FEED_FETCH_ERROR_CODES)[number] =>
  typeof code === 'string' && (FEED_FETCH_ERROR_CODES as readonly string[]).includes(code);

type Translate = (key: string, options?: Record<string, unknown>) => string;

const isConfigCode = (code: unknown): code is FeedConfigErrorCode =>
  typeof code === 'string' && (FEED_CONFIG_ERROR_CODES as readonly string[]).includes(code);

/**
 * What to tell the user about a feed failure: a known problem (e.g. the
 * feed has no address) in their language with what to do, otherwise the
 * server's own message.
 */
export const feedErrorText = (t: Translate, error: { message?: string; code?: unknown }): string => {
  if (isConfigCode(error.code)) return t(`listingFeeds:configError.${error.code}`, { defaultValue: error.message });
  if (isFetchCode(error.code)) {
    return t(`listingFeeds:fetchError.${error.code}`, { defaultValue: FETCH_ERROR_DEFAULTS[error.code] });
  }
  return error.message ?? '';
};
