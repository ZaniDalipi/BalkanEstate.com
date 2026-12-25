import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { CITY_FIELD, CITY_LABEL, type CityFieldProps } from './cityFieldProps';

/** The photo (preview, pick or replace, size advice, upload error) and its optional credit line. */
const CityPhotoFields: React.FC<CityFieldProps & { uploading: boolean; uploadError: string | null; onFile: (file: File) => void }> = ({ draft, set, uploading, uploadError, onFile }) => {
    const { t } = useTranslation(['admin']);
    return (
        <>
            <div className="flex items-start gap-4">
                <div className="h-28 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                    {draft.imageUrl && (
                        <img
                            src={optimizeImageUrl(draft.imageUrl, { width: 192, height: 224, crop: 'fill', gravity: 'auto' }) || draft.imageUrl}
                            alt=""
                            className="h-full w-full object-cover"
                        />
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <label className="inline-block cursor-pointer rounded-lg bg-neutral-100 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-neutral-200">
                        {uploading
                            ? t('admin:cityShowcase.uploading', 'Uploading…')
                            : draft.imageUrl
                                ? t('admin:cityShowcase.replacePhoto', 'Replace photo')
                                : t('admin:cityShowcase.choosePhoto', 'Choose photo')}
                        <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploading}
                            onChange={e => {
                                const file = e.target.files?.[0];
                                e.target.value = ''; // allow re-picking the same file
                                if (file) onFile(file);
                            }}
                        />
                    </label>
                    <p className="mt-2 text-[11px] text-gray-400">
                        {t('admin:cityShowcase.photoSpec', 'Panels are tall — upload a portrait photo, 1600 × 2000 or as close as you have. Other shapes are cropped, never squashed. Max 10 MB.')}
                    </p>
                    {uploadError && <p className="mt-2 text-sm text-red-600" role="alert">{uploadError}</p>}
                </div>
            </div>

            <div>
                <label className={CITY_LABEL} htmlFor="cs-credit">{t('admin:cityShowcase.imageCredit', 'Photo credit (optional)')}</label>
                <input
                    id="cs-credit"
                    className={CITY_FIELD}
                    value={draft.imageCredit}
                    onChange={e => set({ imageCredit: e.target.value })}
                    maxLength={200}
                    placeholder={t('admin:cityShowcase.imageCreditPlaceholder', 'Photo by Jane Doe on Unsplash')}
                />
                <p className="mt-1 text-[11px] text-gray-400">
                    {t('admin:cityShowcase.imageCreditHint', 'If this photo came from Unsplash, Pexels, or anywhere else, paste the credit line here — most sites show one next to the download button. It appears in a small caption on the panel.')}
                </p>
            </div>
        </>
    );
};

export default CityPhotoFields;
