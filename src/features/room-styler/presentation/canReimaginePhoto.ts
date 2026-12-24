import { isMediaCdnUrl, originalProxiedUrl, shouldProxyImage } from '@/src/infrastructure/media/mediaConfig';
import { isCloudinaryPhotoUrl } from '@/src/infrastructure/media/legacyCloudinary';
import type { PhotoOwner } from '../domain/photoOwner';

/**
 * Whether the AI Room Styler can work on this photo.
 *
 *  - Our own stored photos (media CDN / R2, or listings still on Cloudinary).
 *  - External photos (feed listings, import drafts, developments), which stay
 *    on the source site: the server fetches them on demand without storing
 *    them, but only after checking they belong to `owner`, so one is needed.
 */
export const canReimaginePhoto = (url: string | undefined | null, owner?: PhotoOwner): boolean => {
  if (!url) return false;
  if (isMediaCdnUrl(url) || isCloudinaryPhotoUrl(url)) return true;
  if (!owner) return false;
  return originalProxiedUrl(url) !== null || shouldProxyImage(url);
};
