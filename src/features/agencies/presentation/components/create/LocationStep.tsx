import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { BALKAN_LOCATIONS } from '@/src/shared/geo/balkanLocations';
import { inputClasses, labelClasses, selectClasses } from './createFormStyles';
import type { CreateAgencyForm } from '../../hooks/create/useCreateAgencyForm';

/** Step 2: country, city (from the country's list), address and postal code. */
const LocationStep: React.FC<{ form: CreateAgencyForm }> = ({ form }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  const { formData, handleInputChange, availableCities } = form;
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
      <h2 className="text-xl font-bold text-neutral-800 mb-6 flex items-center gap-3">
        <SoftIcon name="pin" className="w-10 h-10 flex-shrink-0" />
        {t('create.sections.location', 'Location')}
      </h2>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="country" className={labelClasses}>
              {t('create.fields.country', 'Country')} <span className="text-red-500">*</span>
            </label>
            <select
              id="country"
              name="country"
              value={formData.country}
              onChange={handleInputChange}
              className={selectClasses}
              required
            >
              <option value="">{t('create.placeholders.selectCountry', 'Select a country')}</option>
              {BALKAN_LOCATIONS.map((country) => (
                <option key={country.code} value={country.name}>
                  {country.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="city" className={labelClasses}>
              {t('create.fields.city', 'City')} <span className="text-red-500">*</span>
            </label>
            <select
              id="city"
              name="city"
              value={formData.city}
              onChange={handleInputChange}
              className={selectClasses}
              required
              disabled={!formData.country}
            >
              <option value="">
                {formData.country
                  ? t('create.placeholders.selectCity', 'Select a city')
                  : t('create.placeholders.selectCountryFirst', 'Select country first')}
              </option>
              {availableCities.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <label htmlFor="address" className={labelClasses}>
              {t('create.fields.address', 'Street Address')}
            </label>
            <input
              type="text"
              id="address"
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              placeholder={t('create.placeholders.address', 'e.g., 123 Main Street, Building A')}
              className={inputClasses}
            />
          </div>
          <div>
            <label htmlFor="zipCode" className={labelClasses}>
              {t('create.fields.zipCode', 'Zip / Postal Code')}
            </label>
            <input
              type="text"
              id="zipCode"
              name="zipCode"
              value={formData.zipCode}
              onChange={handleInputChange}
              placeholder={t('create.placeholders.zipCode', 'e.g., 11000')}
              className={inputClasses}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LocationStep;
