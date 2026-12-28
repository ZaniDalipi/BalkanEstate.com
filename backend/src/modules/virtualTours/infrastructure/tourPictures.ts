/** Finding the panoramas an owner uploaded for a listing. */
import mongoose from 'mongoose';
import MediaAsset from '../../../models/MediaAsset';
import { storedUrlFor } from '../../../services/media/r2MediaStore';
import type { TourRoom } from '../domain/tourRooms';

export type TourPicture = Pick<TourRoom, 'url' | 'width' | 'height'>;

/**
 * Of `keys`, the panoramas this owner may use for this listing: their own, not
 * yet on a listing or already on this one. Anything else is simply not found.
 */
export const ownTourPictures = async (keys: string[], ownerId: string, listingId?: string): Promise<Map<string, TourPicture>> => {
  if (!keys.length) return new Map();
  const assets = await MediaAsset.find({
    key: { $in: keys },
    kind: 'property-tour',
    ownerId: new mongoose.Types.ObjectId(ownerId),
    propertyId: { $in: listingId ? [null, new mongoose.Types.ObjectId(listingId)] : [null] },
  })
    .select('key bucket width height')
    .lean();
  return new Map(assets.map((a) => [a.key, { url: storedUrlFor(a.key, a.bucket), width: a.width, height: a.height }]));
};
