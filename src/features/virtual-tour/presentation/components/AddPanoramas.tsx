import React from 'react';
import { useTranslation } from 'react-i18next';
import { ImagePlus } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { PANORAMA_TYPES } from '../../domain/panoramaFile';

interface AddPanoramasProps {
  disabled: boolean;
  /** Being uploaded: the `at`-th of `of`. */
  progress: { at: number; of: number } | null;
  onFiles: (files: File[]) => void;
}

/** The button that picks 360° pictures from the device, with how far their upload is. */
export const AddPanoramas: React.FC<AddPanoramasProps> = ({ disabled, progress, onFiles }) => {
  const { t } = useTranslation('virtualTour');
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <label className={cn('inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 focus-within:ring-2 focus-within:ring-primary hover:bg-slate-50 sm:w-auto', disabled && 'pointer-events-none opacity-50')}>
        <ImagePlus className="h-4 w-4" aria-hidden="true" />
        {t('editor.add', 'Add 360° pictures')}
        <input
          type="file"
          multiple
          accept={PANORAMA_TYPES.join(',')}
          disabled={disabled}
          className="sr-only"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = '';
            if (files.length) onFiles(files);
          }}
        />
      </label>
      {progress && <span role="status" className="text-sm text-slate-600">{t('editor.uploading', { ...progress, defaultValue: 'Uploading {{at}} of {{of}}…' })}</span>}
    </div>
  );
};
