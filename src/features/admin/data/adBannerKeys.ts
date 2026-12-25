/**
 * The ad banner screen's query key, apart from adminKeys: that screen ships
 * in the `promo-slots` chunk every page preloads (see vite.config.ts), and a
 * manual chunk takes in what its modules import, so importing the whole key
 * factory would put it in every page's first download. adminKeys.adBanners()
 * is this same key.
 */
export const adBannerKeys = {
  all: () => ['admin', 'adBanners'] as const,
};
