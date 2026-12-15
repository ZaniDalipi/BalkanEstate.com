import Property from '../../models/Property';
import { isValidObjectId } from '../../utils/validateParams';
import { fetchExternalImage, ImageProxyError } from '../imageProxy/imageProxyService';

/**
 * Feed photos for the AI room styler.
 *
 * Listings imported from external feeds keep their photos on the source site;
 * we never copy them into storage. To restyle one we fetch it on demand (behind
 * the image proxy's SSRF guard), hand it to the model and forget it. Only the
 * generated result goes back to the browser, where the user can download it.
 */

export type FeedPhotoResult =
  | { ok: true; buffer: Buffer }
  | { ok: false; status: number; message: string };

/** The source behind our resizing-proxy URL (`…/image-proxy?url=…`), else the URL itself. */
export const unwrapImageProxyUrl = (rawUrl: string): string => {
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.pathname.endsWith('/image-proxy')) return rawUrl;
    const source = parsed.searchParams.get('url');
    return source && /^https?:\/\//i.test(source) ? source : rawUrl;
  } catch {
    return rawUrl;
  }
};

/** True when `url` is the cover or one of the photos of listing `propertyId`. */
export const isListingPhoto = async (propertyId: unknown, url: string): Promise<boolean> => {
  if (typeof propertyId !== 'string' || !isValidObjectId(propertyId)) return false;
  const found = await Property.exists({
    _id: propertyId,
    $or: [{ imageUrl: url }, { 'images.url': url }],
  });
  return !!found;
};

/**
 * Fetch an external listing photo for restyling. The photo must belong to the
 * given listing, so the styler can't be used to pull arbitrary images.
 */
export const fetchFeedPhoto = async (imageUrl: string, propertyId: unknown): Promise<FeedPhotoResult> => {
  const sourceUrl = unwrapImageProxyUrl(imageUrl);
  if (!/^https?:\/\//i.test(sourceUrl)) {
    return { ok: false, status: 400, message: 'imageUrl must be a listing photo URL.' };
  }
  if (!(await isListingPhoto(propertyId, sourceUrl))) {
    return { ok: false, status: 400, message: 'imageUrl must be a photo of this listing.' };
  }
  try {
    return { ok: true, buffer: await fetchExternalImage(sourceUrl) };
  } catch (error) {
    if (error instanceof ImageProxyError && error.status === 413) {
      return { ok: false, status: 400, message: 'Source image is too large.' };
    }
    return { ok: false, status: 400, message: 'Could not fetch the source image.' };
  }
};
