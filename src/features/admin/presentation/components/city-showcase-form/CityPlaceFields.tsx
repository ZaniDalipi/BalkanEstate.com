import React from 'react';
import { useTranslation } from 'react-i18next';
import { COUNTRY_NAMES } from '../../../domain/cityShowcaseDraft';
import { CITY_FIELD, CITY_LABEL, type CityFieldProps } from './cityFieldProps';

/** Country (a closed select) and city (free text over the datalist of cities still free), naming the cities already taken. */
const CityPlaceFields: React.FC<CityFieldProps & { cityOptions: string[]; takenCities: string[] }> = ({ draft, set, cityOptions, takenCities }) => {
    const { t } = useTranslation(['admin']);
    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
                <label className={CITY_LABEL} htmlFor="cs-country">{t('admin:cityShowcase.country', 'Country')}</label>
                <select
                    id="cs-country"
                    className={CITY_FIELD}
                    value={draft.country}
                    onChange={e => set({ country: e.target.value })}
                >
                    <option value="" disabled>
                        {t('admin:cityShowcase.countryPlaceholder', 'Select a country…')}
                    </option>
                    {COUNTRY_NAMES.map(name => (
                        <option key={name} value={name}>{name}</option>
                    ))}
                </select>
            </div>
            <div>
                <label className={CITY_LABEL} htmlFor="cs-city">{t('admin:cityShowcase.city', 'City')}</label>
                <input
                    id="cs-city"
                    className={CITY_FIELD}
                    list="cs-city-options"
                    value={draft.city}
                    onChange={e => set({ city: e.target.value })}
                    maxLength={80}
                    autoComplete="off"
                    placeholder={draft.country ? t('admin:cityShowcase.cityPlaceholder', 'Pick one or type a new city') : undefined}
                />
                <datalist id="cs-city-options">
                    {cityOptions.map(name => (
                        <option key={name} value={name} />
                    ))}
                </datalist>
                <p className="mt-1 text-[11px] text-gray-400">
                    {t('admin:cityShowcase.cityHint', 'The name shown on the panel. Not listed? Type it — it gets saved for next time too.')}
                </p>
                {/* Named, not just missing: a curator who cannot
                    find Tirana in the list needs to know it is
                    already a panel, not that the list is broken. */}
                {takenCities.length > 0 && (
                    <p className="mt-1 text-[11px] text-gray-400">
                        {t('admin:cityShowcase.cityTakenHint', 'Already in the gallery, so not listed: {{cities}}', {
                            cities: takenCities.join(' · '),
                        })}
                    </p>
                )}
            </div>
        </div>
    );
};

export default CityPlaceFields;
