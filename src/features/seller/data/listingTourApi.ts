/** Uploading a 360° picture for a listing. It joins the listing when that is saved. */
import { uploadRequest } from '@/src/shared/api';
import type { TourRoom } from '@/src/features/virtual-tour';

export type UploadedPanorama = Required<Pick<TourRoom, 'url' | 'publicId' | 'width' | 'height'>>;

export const uploadListingPanorama = async (file: File): Promise<UploadedPanorama> => {
  const form = new FormData();
  form.append('panorama', file);
  const { picture } = await uploadRequest<{ picture: UploadedPanorama }>('/properties/tour-rooms', form);
  return picture;
};
