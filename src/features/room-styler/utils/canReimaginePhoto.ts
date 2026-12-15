import { isMediaCdnUrl, originalProxiedUrl, shouldProxyImage } from '@/config/mediaConfig';
import { isCloudinaryPhotoUrl } from '@/config/legacyCloudinary';

/**
 * Whether the AI Room Styler can work on this photo.
 *
 *  - Our own stored photos (media CDN / R2, or listings still on Cloudinary).
 *  - Photos of imported feed listings, which stay on the source site: the
 *    server fetches them on demand without storing them, but only for a photo
 *    of a listing, so a listing id is needed.
 */
export const canReimaginePhoto = (url: string | undefined | null, propertyId?: string): boolean => {
  if (!url) return false;
  if (isMediaCdnUrl(url) || isCloudinaryPhotoUrl(url)) return true;
  if (!propertyId) return false;
  return originalProxiedUrl(url) !== null || shouldProxyImage(url);
};
