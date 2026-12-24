import Property from '../../models/Property';
import Development from '../../models/Development';
import ImportedListingDraft from '../../models/ImportedListingDraft';
import { isValidObjectId } from '../../shared/utils/validateParams';
import { fetchExternalImage, ImageProxyError } from '../imageProxy/imageProxyService';

/**
 * Feed photos for the AI room styler.
 *
 * Listings imported from external feeds (and their drafts awaiting review, or
 * a development's photos linked from elsewhere) keep their photos on the
 * source site; we never copy them into storage. To restyle one we fetch it on
 * demand (behind the image proxy's SSRF guard), hand it to the model and
 * forget it. Only the generated result goes back to the browser, where the
 * user can download it.
 */

export type FeedPhotoResult =
  | { ok: true; buffer: Buffer }
  | { ok: false; status: number; message: string; reason: 'bad_url' | 'not_owned' | 'too_large' | 'fetch_failed' };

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

/** What a photo must belong to before we fetch it for the styler. */
export type PhotoOwner =
  | { kind: 'property'; id: string }
  | { kind: 'development'; id: string }
  | { kind: 'draft'; id: string; userId: string }
  /**
   * No owner was sent (an older app, or a viewer that doesn't know its
   * listing): the photo must then be a photo of some published listing.
   */
  | { kind: 'anyListing' };

/**
 * The owner named in a restyle request body; `anyListing` when none is. A
 * draft is private to the account that imported it, so it needs the
 * signed-in user's id.
 */
export const photoOwnerFromBody = (
  body: { propertyId?: unknown; developmentId?: unknown; draftId?: unknown },
  userId: string | undefined
): PhotoOwner => {
  const valid = (id: unknown): id is string => typeof id === 'string' && isValidObjectId(id);
  if (valid(body.propertyId)) return { kind: 'property', id: body.propertyId };
  if (valid(body.developmentId)) return { kind: 'development', id: body.developmentId };
  if (valid(body.draftId) && userId) return { kind: 'draft', id: body.draftId, userId };
  return { kind: 'anyListing' };
};

/** True when `url` is one of the owner's photos. */
export const photoBelongsTo = async (owner: PhotoOwner, url: string): Promise<boolean> => {
  switch (owner.kind) {
    case 'anyListing':
      // `images` holds every photo, the cover included (indexed).
      return !!(await Property.exists({ 'images.url': url }));
    case 'property':
      return !!(await Property.exists({ _id: owner.id, $or: [{ imageUrl: url }, { 'images.url': url }] }));
    case 'development':
      return !!(await Development.exists({
        _id: owner.id,
        $or: [{ coverImage: url }, { 'gallery.url': url }, { 'milestones.photoUrl': url }],
      }));
    case 'draft':
      return !!(await ImportedListingDraft.exists({
        _id: owner.id,
        userId: owner.userId,
        $or: [{ 'data.imageUrl': url }, { 'data.images.url': url }, { 'data.images': url }],
      }));
  }
};

/**
 * Fetch an external photo for restyling. It must belong to the named owner,
 * so the styler can't be used to pull arbitrary images.
 */
export const fetchFeedPhoto = async (imageUrl: string, owner: PhotoOwner): Promise<FeedPhotoResult> => {
  const sourceUrl = unwrapImageProxyUrl(imageUrl);
  if (!/^https?:\/\//i.test(sourceUrl)) {
    return { ok: false, status: 400, message: 'This photo address could not be read.', reason: 'bad_url' };
  }
  if (!(await photoBelongsTo(owner, sourceUrl))) {
    return { ok: false, status: 400, message: 'This photo is not part of this listing.', reason: 'not_owned' };
  }
  try {
    return { ok: true, buffer: await fetchExternalImage(sourceUrl) };
  } catch (error) {
    if (error instanceof ImageProxyError && error.status === 413) {
      return { ok: false, status: 400, message: 'Source image is too large.', reason: 'too_large' };
    }
    return { ok: false, status: 502, message: 'Could not fetch the photo from the source site. Please try again.', reason: 'fetch_failed' };
  }
};
