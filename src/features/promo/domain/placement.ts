import type { AdBanner, AdPlacement } from './promoTypes';

/** The banners of one placement, in the admin's order. */
export function selectByPlacement(banners: AdBanner[] | undefined, placement: AdPlacement): AdBanner[] {
  if (!banners) return [];
  return banners
    .filter((b) => b.placement === placement)
    .sort((a, b) => a.order - b.order);
}
