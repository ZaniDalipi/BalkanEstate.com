import { useCallback, useState } from 'react';
import { convertToUploadableImage } from '@/shared/utils/imageConversion';
import { checkImageFile } from '../../domain/imageFile';

interface ImageSlot {
  file: File | null;
  preview: string | null;
  /** Picks a file: converts iPhone photos, checks it, previews it. */
  pick: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  remove: () => void;
}

/** The message key for a file that cannot be used. */
export type ImageProblem = 'form.errors.logoInvalidType' | 'form.errors.logoTooLarge';

function useImageSlot(initialPreview: string | null, onProblem: (key: ImageProblem) => void, onPicked: () => void): ImageSlot {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(initialPreview);

  const pick = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    // Convert HEIC/HEIF (iPhone photos) to JPEG so it previews and uploads correctly.
    const converted = await convertToUploadableImage(selected);
    const check = checkImageFile(converted);
    if (check.ok === false) {
      onProblem(check.reason === 'type' ? 'form.errors.logoInvalidType' : 'form.errors.logoTooLarge');
      return;
    }
    setFile(converted);
    onPicked();
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(converted);
  }, [onProblem, onPicked]);

  const remove = useCallback(() => {
    setFile(null);
    setPreview(null);
  }, []);

  return { file, preview, pick, remove };
}

/** The logo and banner the form uploads after the listing is saved. */
export function useListingImages(
  initial: { logoUrl: string | null; bannerUrl: string | null },
  onProblem: (key: ImageProblem) => void,
  onPicked: () => void,
) {
  return {
    logo: useImageSlot(initial.logoUrl, onProblem, onPicked),
    banner: useImageSlot(initial.bannerUrl, onProblem, onPicked),
  };
}

export type ListingImages = ReturnType<typeof useListingImages>;
