import { useState } from 'react';
import { convertToUploadableImage, isHeicFile } from '@/src/shared/utils/imageConversion';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { uploadAgencyCover, uploadAgencyLogo } from '../../../data/agencyApi';
import type { AgencyDetail, ImageKind } from '../../../domain/agencyTypes';
import type { AgencyPatch } from './useAgencyPageData';
import { useAgencyT } from './useAgencyT';

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Uploading the agency's logo (the owner) and cover image (its admins). The
 * picked image shows at once; iPhone photos are converted first. A failed upload
 * puts the previous image back and shows why.
 */
export const useAgencyImageUpload = (agency: AgencyDetail, patch: AgencyPatch, can: Record<ImageKind, boolean>) => {
  const t = useAgencyT();
  const { success, error } = useNotification();
  const [uploading, setUploading] = useState<Record<ImageKind, boolean>>({ logo: false, cover: false });
  const [uploadError, setUploadError] = useState('');

  /** The image to upload, or null (with the reason shown) when it can't be. */
  const prepare = async (selected: File): Promise<File | null> => {
    if (!selected.type.startsWith('image/') && !isHeicFile(selected)) {
      setUploadError(t('messages.selectImageFile'));
      return null;
    }
    const file = await convertToUploadableImage(selected);
    if (file.size > MAX_BYTES) {
      setUploadError(t('messages.imageSizeLimit'));
      return null;
    }
    return file;
  };

  const upload = async (kind: ImageKind, selected: File) => {
    if (!can[kind]) return;
    const file = await prepare(selected);
    if (!file) return;
    const previous = kind === 'logo' ? agency.logo : agency.coverImage;
    const field = kind === 'logo' ? 'logo' : 'coverImage';
    const preview = URL.createObjectURL(file);
    patch(a => ({ ...a, [field]: preview }));
    setUploading(u => ({ ...u, [kind]: true }));
    setUploadError('');
    try {
      if (kind === 'logo') {
        const data = await uploadAgencyLogo(agency._id, file);
        patch(a => ({ ...a, logo: data.logo || data.agency?.logo || a.logo, logoPublicId: data.agency?.logoPublicId || a.logoPublicId }));
        await success(t('messages.logoUpdatedTitle', 'Logo Updated'), t('messages.logoUpdated'));
      } else {
        const data = await uploadAgencyCover(agency._id, file);
        patch(a => ({
          ...a,
          coverImage: data.coverImage || data.agency?.coverImage || a.coverImage,
          coverImagePublicId: data.agency?.coverImagePublicId || a.coverImagePublicId,
        }));
        await success(t('messages.coverUpdatedTitle', 'Cover Updated'), t('messages.coverUpdated', 'Banner image updated successfully'));
      }
    } catch (err) {
      patch(a => ({ ...a, [field]: previous }));
      const message = err instanceof Error ? err.message : t('messages.uploadFailed', 'Upload failed');
      setUploadError(message);
      if (kind === 'cover') await error(t('agencies:ui.agencyDetailPage.uploadFailed', 'Upload Failed'), message);
    } finally {
      URL.revokeObjectURL(preview);
      setUploading(u => ({ ...u, [kind]: false }));
    }
  };

  return { uploading, uploadError, uploadLogo: (f: File) => upload('logo', f), uploadCover: (f: File) => upload('cover', f) };
};
