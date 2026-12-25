/** The site's name, defaults, origins and languages, as the head and the schemas name them. */
export const SITE_NAME = 'BalkanEstateAI';
export const DEFAULT_DESCRIPTION = 'Search property for sale and rent in ten Balkan countries — Albania, Bosnia and Herzegovina, Bulgaria, Croatia, Greece, Kosovo, Montenegro, North Macedonia, Romania and Serbia — with maps, floor plans, virtual tours and buying guides.';
export const DEFAULT_IMAGE = '/og-image.jpg';
export const BASE_URL = typeof window !== 'undefined' ? window.location.origin : 'https://balkanestateai.com';
/**
 * Canonical and hreflang URLs always name the production site, so a preview
 * deployment or a localhost session never tells a crawler that it is the
 * original.
 */
export const SITE_ORIGIN = 'https://balkanestateai.com';

// All supported languages for hreflang tags
export const HREFLANG_LANGUAGES = ['en', 'sq', 'sr', 'bg', 'hr', 'bs', 'mk', 'me', 'ro', 'el'] as const;
export const LANG_PREFIX = new RegExp(`^/(${HREFLANG_LANGUAGES.join('|')})(?=/|$)`);

// Map language codes to og:locale format
export const OG_LOCALE_MAP: Record<string, string> = {
  en: 'en_US', sq: 'sq_AL', sr: 'sr_RS', bg: 'bg_BG',
  hr: 'hr_HR', bs: 'bs_BA', mk: 'mk_MK', me: 'sr_ME',
  ro: 'ro_RO', el: 'el_GR',
};
