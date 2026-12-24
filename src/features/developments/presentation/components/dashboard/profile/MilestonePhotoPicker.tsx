import React from 'react';
import { useTranslation } from 'react-i18next';
import { ImageOff } from 'lucide-react';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { cn } from '@/src/shared/utils/cn';

interface MilestonePhotoPickerProps {
  /** The residence's own photos (cover and gallery): the only ones allowed. */
  photos: string[];
  value: string;
  onChange: (url: string) => void;
  error?: string;
  index: number;
}

/** Pick one of the residence's photos for a milestone, or none. */
export const MilestonePhotoPicker: React.FC<MilestonePhotoPickerProps> = ({ photos, value, onChange, error, index }) => {
  const { t } = useTranslation('developments');
  if (photos.length === 0) {
    return <p className="text-xs text-slate-500">{t('profile.milestones.noPhotos', 'Add photos to the project gallery to show them here.')}</p>;
  }
  const option = (url: string, i: number) => (
    <button
      key={url || 'none'}
      type="button"
      role="radio"
      aria-checked={value === url}
      aria-label={url ? t('profile.milestones.photoN', { n: i, defaultValue: 'Photo {{n}}' }) : t('profile.milestones.noPhoto', 'No photo')}
      onClick={() => onChange(url)}
      className={cn(
        'flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        value === url ? 'border-primary ring-2 ring-primary/40' : 'border-slate-200'
      )}
    >
      {url ? <img src={optimizeImageUrl(url, { width: 80, height: 80 })} alt="" className="h-full w-full object-cover" /> : <ImageOff className="h-4 w-4 text-slate-400" aria-hidden="true" />}
    </button>
  );
  return (
    <div>
      <div role="radiogroup" aria-label={t('profile.milestones.photo', { n: index + 1, defaultValue: 'Photo for milestone {{n}}' })} className="flex flex-wrap gap-1.5">
        {option('', 0)}
        {photos.map((url, i) => option(url, i + 1))}
      </div>
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
};
