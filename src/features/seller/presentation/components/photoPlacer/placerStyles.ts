import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';

export const PLACER_ICON_BUTTON = 'w-9 h-9 flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors';

/** Translation namespaces the placer reads. */
export const PLACER_NS = ['seller', 'common'] as const;

/**
 * Sized media CDN URL for a photo. Freshly picked photos are blob:
 * previews, which the optimiser rejects — those are shown as they are.
 */
export const photoSrc = (url: string, width: number) => optimizeImageUrl(url, { width, quality: 'auto' }) || url;
