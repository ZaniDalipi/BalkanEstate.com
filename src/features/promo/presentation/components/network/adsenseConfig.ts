/** AdSense settings from the build: publisher, test mode, slot ids, and releasing the request pause. */
import type { AdFormat } from '../../../domain/adFormats';

/**
 * This site's publisher id. Hard-coded as the default because it is public
 * anyway — it sits in ads.txt and in the tag in index.html — and because a
 * missing env var should not quietly turn ad revenue off. The env var still
 * overrides it, e.g. for a fork or a separate staging property.
 *
 * Keep in step with the client in index.html's AdSense tag.
 */
const DEFAULT_CLIENT = 'ca-pub-8280125236799216';

export const CLIENT: string = import.meta.env.VITE_ADSENSE_CLIENT || DEFAULT_CLIENT;

/**
 * Ask AdSense for test ads instead of real ones.
 *
 * On by default while developing, and switchable on a deployed build with
 * VITE_ADSENSE_TEST_MODE=true — which is the only way to actually exercise the
 * connection, since AdSense does not serve to localhost and will not serve real
 * ads until the account is approved.
 *
 * It also protects the account: real ads loaded or clicked by the people
 * building the site are invalid traffic, and that is what gets AdSense accounts
 * suspended. Leave it off on the production build.
 */
export const IS_TEST_MODE =
  import.meta.env.VITE_ADSENSE_TEST_MODE === 'true' || import.meta.env.DEV;

export const slotForFormat = (format: AdFormat): string | undefined => {
  const tall = format === 'skyscraper' || format === 'halfpage';
  return (
    (tall ? import.meta.env.VITE_ADSENSE_SLOT_SIDEBAR : import.meta.env.VITE_ADSENSE_SLOT_LEADERBOARD) ||
    import.meta.env.VITE_ADSENSE_SLOT
  );
};

/**
 * Slot id for the sticky bar. Its own id if one is set, otherwise the shared
 * horizontal id — so an unbooked sticky bar fills from AdSense like every other
 * empty slot, rather than sitting there earning nothing.
 */
export const stickyNetworkSlot = (): string | undefined =>
  import.meta.env.VITE_ADSENSE_SLOT_STICKY || slotForFormat('leaderboard');

/**
 * Let AdSense start requesting ads.
 *
 * index.html sets `pauseAdRequests = 1` before the tag loads, so the tag is
 * present for verification and for Google's crawler while no ad — and so no
 * advertising cookie — is requested. Releasing the pause is the moment ads
 * actually begin, and it happens only once marketing consent is in hand.
 */
export const resumeAdRequests = () => {
  if (typeof window === 'undefined') return;
  // adsbygoogle is an array that also carries config flags, so it must stay an
  // array — push({}) is called on it below.
  const w = window as unknown as { adsbygoogle?: unknown[] & { pauseAdRequests?: number } };
  w.adsbygoogle = w.adsbygoogle || ([] as unknown[] & { pauseAdRequests?: number });
  w.adsbygoogle.pauseAdRequests = 0;
};

