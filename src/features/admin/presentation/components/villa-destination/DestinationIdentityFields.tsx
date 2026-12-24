import React from 'react';
import { useTranslation } from 'react-i18next';
import { SEEDED_COUNTRIES } from '@/src/infrastructure/media/seededCityImages';
import type { DestinationDraft } from '../../../domain/villaDestinationDraft';
import { fieldClass, labelClass } from './destinationFieldStyles';

/** The name, the search term and the country. */
const DestinationIdentityFields: React.FC<{ draft: DestinationDraft; set: (patch: Partial<DestinationDraft>) => void; firstFieldRef: React.RefObject<HTMLInputElement> }> = ({ draft, set, firstFieldRef }) => {
    const { t } = useTranslation(['admin']);
    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
                <label className={labelClass} htmlFor="vd-name">{t('admin:villaDestinations.name', 'Name')}</label>
                <input ref={firstFieldRef} id="vd-name" className={fieldClass} value={draft.name} onChange={e => set({ name: e.target.value })} maxLength={80} />
            </div>
            <div>
                <label className={labelClass} htmlFor="vd-query">{t('admin:villaDestinations.query', 'Search term')}</label>
                <input id="vd-query" className={fieldClass} value={draft.query} onChange={e => set({ query: e.target.value })} maxLength={80} />
                <p className="mt-1 text-[11px] text-gray-400">
                    {t('admin:villaDestinations.queryHint', 'Sent to the villas page as the location search.')}
                </p>
            </div>
            <div>
                <label className={labelClass} htmlFor="vd-country">{t('admin:villaDestinations.country', 'Country')}</label>
                {/* A list, not free text: the country is matched
                    against the seeded photo table and shown on the
                    card, so a typo silently costs the photo. */}
                <select
                    id="vd-country"
                    className={fieldClass}
                    value={draft.country}
                    onChange={e => {
                        const country = e.target.value;
                        // Keep the photo country in step unless the
                        // admin has deliberately borrowed another.
                        const keep = draft.imageCountry && draft.imageCountry !== draft.country;
                        set({
                            country,
                            ...(keep ? {} : { imageCountry: country, imageCity: '' }),
                        });
                    }}
                >
                    <option value="">{t('admin:villaDestinations.choose', 'Choose…')}</option>
                    {SEEDED_COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
            </div>
        </div>
    );
};

export default DestinationIdentityFields;
