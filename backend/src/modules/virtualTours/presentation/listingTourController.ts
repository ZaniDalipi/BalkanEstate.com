import type { IUser } from '../../../models/User';
import { handle } from '../../../shared/http';
import { addListingPanorama } from '../application/listingTourService';

/** POST /api/properties/tour-rooms (multipart `panorama`): one 360° picture for a listing being written or edited. */
export const uploadListingTourRoom = handle(async (req, res) => {
  res.status(201).json({ picture: await addListingPanorama(String((req.user as IUser)._id), req.file?.buffer) });
}, 'Could not upload the 360° picture');
