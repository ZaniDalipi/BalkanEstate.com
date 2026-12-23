import { useQuery } from '@tanstack/react-query';
import { adBannerKeys } from '../../data/promoKeys';
import { fetchAdBanners } from '../../data/bannerApi';
import type { AdBanner, AdPage } from '../../domain/promoTypes';

export { selectByPlacement } from '../../domain/placement';

/**
 * Fetch active ad banners for the current page. Results are cached per page and
 * shared across placements, so every placement on a page reuses one request.
 */
export function useAdBanners(page: AdPage) {
  return useQuery<AdBanner[]>({
    queryKey: adBannerKeys.publicByPage(page),
    queryFn: () => fetchAdBanners(page),
    staleTime: 5 * 60 * 1000, // 5 minutes — ads change rarely
    gcTime: 10 * 60 * 1000,
  });
}
