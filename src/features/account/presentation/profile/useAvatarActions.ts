import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import type { User } from '@/src/shared/types/models';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { saveAvatarOptions, uploadAvatar } from '../../data/accountApi';
import { SAVED_FLASH_MS } from '../../domain/accountConstants';
import type { AvatarOptions } from '../../domain/avatarOptions';
import { errorReason } from '../errorReason';

/** Reads a photo as a data URL for the preview. */
const readPreview = (file: File, onRead: (url: string) => void) => {
  const reader = new FileReader();
  reader.onloadend = () => { if (typeof reader.result === 'string') onRead(reader.result); };
  reader.readAsDataURL(file);
};

/**
 * Saving a built avatar or uploading a photo. Each clears the other on the
 * server; the photo previews while it uploads and for two seconds after.
 */
export function useAvatarActions(setFormData: React.Dispatch<React.SetStateAction<User>>, setError: (e: string) => void) {
  const { t } = useTranslation(['account']);
  const { dispatch } = useAppContext();
  const { success } = useNotification();
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const clearTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(clearTimer.current), []);

  const saveOptions = async (options: AvatarOptions) => {
    setError('');
    try {
      const user = await saveAvatarOptions(options);
      dispatch({ type: 'UPDATE_USER', payload: { ...user, avatarUrl: null } });
      setFormData(prev => ({ ...prev, ...user, avatarUrl: undefined }));
      setPreview(null);
      success(t('profile.success', 'Success'), t('profile.avatarSaved', 'Avatar saved successfully'));
    } catch (err) {
      setError(errorReason(err, 'Failed to save avatar'));
    }
  };

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    setError('');
    try {
      readPreview(file, setPreview);
      const user = await uploadAvatar(file);
      dispatch({ type: 'UPDATE_USER', payload: { ...user, avatarOptions: null } });
      setFormData(prev => ({ ...prev, ...user }));
      success(t('profile.success', 'Success'), t('profile.avatarUploaded', 'Photo uploaded successfully'));
      clearTimer.current = setTimeout(() => setPreview(null), SAVED_FLASH_MS);
    } catch (err) {
      setError(errorReason(err, 'Failed to upload avatar'));
      setPreview(null);
    } finally {
      setUploading(false);
    }
  };

  return { preview, uploading, saveOptions: (o: AvatarOptions) => void saveOptions(o), uploadPhoto: (f: File) => void uploadPhoto(f) };
}
