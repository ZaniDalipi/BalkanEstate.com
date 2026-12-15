import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { convertToUploadableImage, isHeicFile } from '@/src/shared/utils/imageConversion';
import { AVATAR_MAX_BYTES } from '../../domain/accountConstants';

/** The photo chosen in the builder's upload tab: checked (image, at most 5 MB), HEIC turned into JPEG, previewed. */
export function useAvatarPhoto() {
  const { t } = useTranslation(['account']);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const choose = useCallback(async (selected: File) => {
    setError('');
    if (!selected.type.startsWith('image/') && !isHeicFile(selected)) {
      setError(t('account:errors.selectImage'));
      return;
    }
    const converted = await convertToUploadableImage(selected);
    if (converted.size > AVATAR_MAX_BYTES) {
      setError(t('account:errors.imageTooLarge'));
      return;
    }
    setFile(converted);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(converted);
  }, [t]);

  const dropZone = {
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      const dropped = e.dataTransfer.files[0];
      if (dropped) void choose(dropped);
    },
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setDragActive(true); },
    onDragLeave: (e: React.DragEvent) => { e.preventDefault(); setDragActive(false); },
  };

  return { file, preview, error, dragActive, choose, dropZone };
}

export type AvatarPhoto = ReturnType<typeof useAvatarPhoto>;
