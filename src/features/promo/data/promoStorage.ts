/**
 * What the visitor chose this session, in sessionStorage: ad-preview mode and
 * dismissed sticky bars. Storage can be unavailable (private mode, blocked);
 * reads then answer "no" and writes are dropped.
 */

const PREVIEW_KEY = 'adPreviewMode';
const BANNER_DISMISS_PREFIX = 'ad-banner-dismissed:';
/** Dismissing the network-filled bar is remembered for the session, like a booked one. */
const NETWORK_DISMISS_KEY = 'ad-network-sticky-dismissed';

const read = (key: string): boolean => {
  try {
    return sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};

const write = (key: string): void => {
  try {
    sessionStorage.setItem(key, '1');
  } catch {
    /* storage unavailable — the choice lasts until the next load */
  }
};

export const isPreviewStored = (): boolean => read(PREVIEW_KEY);
export const storePreview = (): void => write(PREVIEW_KEY);
export const clearPreview = (): void => {
  try {
    sessionStorage.removeItem(PREVIEW_KEY);
  } catch {
    /* ignore */
  }
};

export const isBannerDismissed = (bannerId: string): boolean => read(`${BANNER_DISMISS_PREFIX}${bannerId}`);
export const dismissBanner = (bannerId: string): void => write(`${BANNER_DISMISS_PREFIX}${bannerId}`);

export const isNetworkBarDismissed = (): boolean => read(NETWORK_DISMISS_KEY);
export const dismissNetworkBar = (): void => write(NETWORK_DISMISS_KEY);
