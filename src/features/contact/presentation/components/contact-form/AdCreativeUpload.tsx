import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  adImageUrl?: string;
  isAdImageUploading: boolean;
  onAdImageSelect?: (file: File) => void;
  onAdImageClear?: () => void;
}

/** The advertiser's image: preview with remove, and upload or replace. */
export const AdCreativeUpload: React.FC<Props> = ({ adImageUrl, isAdImageUploading, onAdImageSelect, onAdImageClear }) => {
  const { t } = useTranslation(['contact', 'common']);
  return (
    <div>
      <label className="block text-xs font-medium text-indigo-900 mb-1">
        {t('contact:advertising.creative', 'Attach your ad image (optional)')}
      </label>
      <div className="flex items-center gap-3 flex-wrap">
        {adImageUrl ? (
          <div className="relative">
            <img
              src={adImageUrl}
              alt={t('contact:ui.contactForm.adCreativePreview', 'ad creative preview')}
              className="h-20 rounded-lg border border-indigo-200 object-contain bg-white"
            />
            {onAdImageClear && (
              <button
                type="button"
                onClick={onAdImageClear}
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white text-xs flex items-center justify-center shadow"
                aria-label={t('contact:advertising.removeImage', 'Remove image')}
              >
                ✕
              </button>
            )}
          </div>
        ) : null}
        <label className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-indigo-300 text-indigo-700 rounded-lg cursor-pointer hover:bg-indigo-50 text-sm font-medium">
          {isAdImageUploading
            ? t('contact:advertising.uploading', 'Uploading…')
            : adImageUrl
            ? t('contact:advertising.replaceImage', 'Replace image')
            : t('contact:advertising.uploadImage', 'Upload image')}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={isAdImageUploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && onAdImageSelect) onAdImageSelect(file);
              e.target.value = '';
            }}
          />
        </label>
      </div>
      <p className="text-xs text-indigo-700/70 mt-1.5">
        {t('contact:advertising.creativeHint', 'PNG or JPG, max 5MB. This helps us place your ad exactly where you want it.')}
      </p>
    </div>
  );
};
