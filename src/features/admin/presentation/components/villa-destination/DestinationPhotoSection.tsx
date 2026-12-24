import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { SEEDED_CITY_IMAGES, SEEDED_COUNTRIES } from '@/src/infrastructure/media/seededCityImages';
import type { DestinationDraft } from '../../../domain/villaDestinationDraft';
import { fieldClass, labelClass } from './destinationFieldStyles';

interface DestinationPhotoSectionProps {
    draft: DestinationDraft;
    set: (patch: Partial<DestinationDraft>) => void;
    uploading: boolean;
    uploadError: string | null;
    handleFile: (file: File) => Promise<void>;
}

/** The destination's own photo, the seeded city photo it falls back to, and the credit line. */
const DestinationPhotoSection: React.FC<DestinationPhotoSectionProps> = ({ draft, set, uploading, uploadError, handleFile }) => {
    const { t } = useTranslation(['admin']);

    // Cities of the destination's own country first — that is the one an admin
    // wants in almost every case — with the rest still reachable below.
    const ownCountry = SEEDED_CITY_IMAGES.filter(c => c.country === draft.country);
    const otherCountries = SEEDED_COUNTRIES.filter(c => c !== draft.country);

    const preview = draft.imageUrl
        ? optimizeImageUrl(draft.imageUrl, { width: 216, height: 300, crop: 'fill', gravity: 'auto' }) || draft.imageUrl
        : null;

    return (
        <div className="rounded-xl border border-gray-200 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                {t('admin:villaDestinations.photo', 'Photo')}
            </p>
            <div className="flex flex-col gap-4 sm:flex-row">
                <div className="h-40 w-28 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-neutral-100">
                    {preview ? (
                        <img src={preview} alt="" className="h-full w-full object-cover" />
                    ) : (
                        <div className="flex h-full items-center justify-center px-2 text-center text-[10px] text-gray-400">
                            {t('admin:villaDestinations.noPhoto', 'Using the city photo')}
                        </div>
                    )}
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <label className="cursor-pointer rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-dark">
                            {uploading
                                ? t('admin:villaDestinations.uploading', 'Uploading…')
                                : draft.imageUrl
                                    ? t('admin:villaDestinations.replacePhotoLong', 'Replace photo')
                                    : t('admin:villaDestinations.uploadPhoto', 'Upload photo')}
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                disabled={uploading}
                                onChange={e => {
                                    const f = e.target.files?.[0];
                                    e.target.value = ''; // allow re-picking the same file
                                    if (f) void handleFile(f);
                                }}
                            />
                        </label>
                        {draft.imageUrl && (
                            <button
                                type="button"
                                onClick={() => set({ imageUrl: '', imagePublicId: '', imageCredit: '', imageCreditUrl: '' })}
                                className="rounded-lg bg-neutral-100 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-neutral-200"
                            >
                                {t('admin:villaDestinations.removePhoto', 'Remove')}
                            </button>
                        )}
                    </div>
                    {uploadError && <p className="text-xs text-red-600" role="alert">{uploadError}</p>}

                    <div>
                        <label className={labelClass} htmlFor="vd-city">
                            {t('admin:villaDestinations.imageCity', 'Fallback photo city')}
                        </label>
                        {/* Only cities that actually have a seeded
                            photo — a free-text name that is not in
                            the table resolves to a 404 and leaves
                            the card on its gradient. */}
                        <select
                            id="vd-city"
                            className={fieldClass}
                            value={draft.imageCity ? `${draft.imageCity}|${draft.imageCountry}` : ''}
                            onChange={e => {
                                const [city, country] = e.target.value.split('|');
                                set({ imageCity: city ?? '', imageCountry: country ?? '' });
                            }}
                        >
                            <option value="">{t('admin:villaDestinations.noCityPhoto', 'None')}</option>
                            {ownCountry.length > 0 && (
                                <optgroup label={draft.country}>
                                    {ownCountry.map(c => (
                                        <option key={`${c.city}|${c.country}`} value={`${c.city}|${c.country}`}>{c.city}</option>
                                    ))}
                                </optgroup>
                            )}
                            {otherCountries.map(co => (
                                <optgroup key={co} label={co}>
                                    {SEEDED_CITY_IMAGES.filter(c => c.country === co).map(c => (
                                        <option key={`${c.city}|${c.country}`} value={`${c.city}|${c.country}`}>{c.city}</option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>
                        <p className="mt-1 text-[11px] text-gray-400">
                            {t('admin:villaDestinations.imageCityHint', 'Used only until you upload a photo for this place.')}
                        </p>
                    </div>

                    {/* Free text, shown on the card exactly as
                        typed. Stock libraries word their
                        attribution their own way, and a field
                        that only took a name would force every
                        one of them into ours. */}
                    <div>
                        <label className={labelClass} htmlFor="vd-credit">
                            {t('admin:villaDestinations.imageCredit', 'Photo credit (optional)')}
                        </label>
                        <input
                            id="vd-credit"
                            className={fieldClass}
                            value={draft.imageCredit}
                            onChange={e => set({ imageCredit: e.target.value })}
                            maxLength={120}
                            placeholder={t('admin:villaDestinations.imageCreditPlaceholder', 'Photo by Jane Doe on Unsplash')}
                        />
                        <p className="mt-1 text-[11px] text-gray-400">
                            {t(
                                'admin:villaDestinations.imageCreditHint',
                                'If the photo came from Unsplash, Pexels or anywhere else, paste their credit line here — most sites show one next to the download button. It appears as a small caption on the card.',
                            )}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DestinationPhotoSection;
