/** Storing one panorama: made smaller when it is larger than is ever shown, refused when it is not a whole sphere. */
import { deleteImage, uploadImage, type UploadOptions } from '../../../services/mediaService';
import { createLogger } from '../../../utils/logger';
import { MAX_PANORAMA_WIDTH, panoramaProblem, type PanoramaProblem, type TourRoom } from '../domain/tourRooms';

const log = createLogger('VirtualTours');

export type StoredPanorama = Required<Pick<TourRoom, 'url' | 'publicId' | 'width' | 'height'>>;

/** Delete a picture; a failure is logged, never the caller's problem. */
export const discardPanorama = async (publicId: string | undefined): Promise<void> => {
  if (!publicId) return;
  try {
    await deleteImage(publicId);
  } catch (err) {
    log.warn('Could not delete a 360° picture:', err);
  }
};

export const storePanorama = async (
  file: Buffer,
  owner: Omit<UploadOptions, 'maxWidth' | 'maxHeight' | 'preserveQuality'>
): Promise<{ ok: true; value: StoredPanorama } | { ok: false; problem: PanoramaProblem }> => {
  const { url, publicId, width, height } = await uploadImage(file, { ...owner, maxWidth: MAX_PANORAMA_WIDTH, maxHeight: MAX_PANORAMA_WIDTH / 2, preserveQuality: true });
  const problem = panoramaProblem(width, height);
  if (!problem) return { ok: true, value: { url, publicId, width, height } };
  await discardPanorama(publicId);
  return { ok: false, problem };
};
