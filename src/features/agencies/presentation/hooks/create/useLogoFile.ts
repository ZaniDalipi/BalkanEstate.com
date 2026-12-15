import { useState } from 'react';
import { convertToUploadableImage } from '@/src/shared/utils/imageConversion';

const MAX_LOGO_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];

/**
 * An agency logo chosen in a form: HEIC/HEIF photos are converted to JPEG,
 * then the type (JPEG, PNG, WebP, SVG) and size (5 MB) are checked.
 */
export const useLogoFile = (messages: { invalidType: string; tooLarge: string }, onError: (message: string) => void) => {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const file = await convertToUploadableImage(selected);
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return onError(messages.invalidType);
    if (file.size > MAX_LOGO_SIZE) return onError(messages.tooLarge);
    setLogoFile(file);
    onError('');
    const reader = new FileReader();
    reader.onloadend = () => setLogoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
  };

  return { logoFile, logoPreview, handleLogoChange, removeLogo };
};
