import type { PropertyImageTag } from '../../../shared/listing/propertyImageTags';
import { organizeListingMedia } from '../../media';
import type { IProperty } from '../infrastructure/models/Property';
import { fileDraftListingMedia } from './draftListingMedia';

/**
 * The browser uploads photos as drafts before the listing exists. Once it does,
 * they are filed under the listing's own folder
 * (users/{name}_{userId}/listings/{title}-{ref}_{propertyId}/photos).
 */
export const fileNewListingMedia = async (property: IProperty): Promise<void> => {
  if (Array.isArray(property.images) && property.images.length > 0) {
    const organized = await organizeListingMedia(
      property.images.map((i) => ({ url: i.url, publicId: i.publicId, tag: i.tag })),
      String(property.sellerId),
      String(property._id),
      property.title
    );
    // organizeListingMedia returns one entry per input, in order, so each
    // photo's floor plan spot is carried across by index.
    const spots = property.images.map((i) => i.floorplanSpot);
    property.images = organized.map((i, idx) => ({
      url: i.url,
      publicId: i.publicId,
      tag: (i.tag as PropertyImageTag) ?? 'other',
      ...(spots[idx] ? { floorplanSpot: spots[idx] } : {}),
    })) as typeof property.images;

    const main = organized.find((i) => i.tag === 'main') ?? organized[0];
    if (main) {
      property.imageUrl = main.url;
      property.imagePublicId = main.publicId;
    }
  }

  // Standalone floorplan (stored separately from images[]) — relocate too.
  if (property.floorplanPublicId) {
    const [organizedFloorplan] = await organizeListingMedia(
      [{ url: property.floorplanUrl ?? '', publicId: property.floorplanPublicId, tag: 'floorplan' }],
      String(property.sellerId),
      String(property._id),
      property.title
    );
    if (organizedFloorplan) {
      property.floorplanUrl = organizedFloorplan.url;
      property.floorplanPublicId = organizedFloorplan.publicId;
    }
  }

  // Anything still in drafts (e.g. the floor-plan gallery).
  await fileDraftListingMedia(property);

  await property.save();
};
