import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Images } from 'lucide-react';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { cn } from '@/src/shared/utils/cn';
import { ResidencePhotoViewer } from './ResidencePhotoViewer';

interface ResidencePhotosButtonProps {
  /** Cover first, then the gallery (see residencePhotos). */
  photos: string[];
  /** `glass` over the cover photo (with small previews on wider screens), `outline` on a white page. */
  variant: 'glass' | 'outline';
  className?: string;
  /** The development, so its external photos can be reimagined. */
  developmentId?: string;
}

/**
 * "Photos (N)" — opens every photo of the residence in the full-screen viewer
 * (swipe, arrows, zoom, Esc to close). Shown only when there is more than the
 * cover to see.
 */
export const ResidencePhotosButton: React.FC<ResidencePhotosButtonProps> = ({ photos, variant, className , developmentId }) => {
  const { t } = useTranslation('developments');
  const [open, setOpen] = useState(false);
  if (photos.length < 2) return null;
  const label = t('gallery.showAll', { n: photos.length, defaultValue: 'Photos ({{n}})' });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'relative inline-flex min-h-[44px] items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-transform active:scale-[0.97] focus:outline-none focus-visible:ring-2 motion-reduce:transition-none',
          variant === 'glass'
            ? 'thumb-glass thumb-glass--clear text-white focus-visible:ring-white'
            : 'thumb-glass text-slate-900 hover:text-primary focus-visible:ring-primary',
          className
        )}
      >
        {variant === 'glass' && (
          <span className="hidden -space-x-2 sm:flex" aria-hidden="true">
            {photos.slice(1, 4).map((url) => (
              <img key={url} src={optimizeImageUrl(url, { width: 80, height: 80 })} alt="" className="h-8 w-8 rounded-lg object-cover ring-2 ring-white/80" />
            ))}
          </span>
        )}
        <Images className="h-4 w-4" aria-hidden="true" />
        {label}
      </button>
      {open && <ResidencePhotoViewer photos={photos} developmentId={developmentId} start={0} onClose={() => setOpen(false)} />}
    </>
  );
};
