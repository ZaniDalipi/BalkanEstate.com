import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/shared/components/ui/Animations';
import { SoftIcon } from '@/src/shared/illustrations';
import { BALKAN_LOCATIONS } from '@/src/shared/geo/balkanLocations';
import type { BusinessListingFormState } from '../../hooks/useBusinessListingForm';
import MapPinField from './MapPinField';
import { FIELD_LABEL, PLAIN_INPUT, SECTION_CARD, SECTION_TITLE, selectClasses } from './formStyles';

/** Country and city (required), address, and the map pin. */
const LocationSection: React.FC<{ form: BusinessListingFormState; idPrefix: string }> = ({ form, idPrefix }) => {
  const { t } = useTranslation('businessDirectory');
  const { fields, fieldError, fieldRefs } = form;
  return (
    <Animated variant="fadeInUp" delay={150}>
      <div className={`${SECTION_CARD} space-y-4`}>
        <div className="flex items-center gap-2">
          <SoftIcon name="pin" className="w-6 h-6 flex-shrink-0" />
          <h2 className={SECTION_TITLE}>{t('form.sections.businessLocation')}</h2>
        </div>
        <p className="text-sm text-neutral-500">{t('form.locationHint')}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${idPrefix}country`} className={FIELD_LABEL}>
              {t('form.fields.country')} <span className="text-red-500">*</span>
            </label>
            <select
              ref={fieldRefs.country}
              id={`${idPrefix}country`}
              value={fields.selectedCountry}
              onChange={fields.handleCountryChange}
              className={selectClasses(fieldError, 'country')}
            >
              <option value="">{t('form.placeholders.selectCountry')}</option>
              {BALKAN_LOCATIONS.map(country => (
                <option key={country.code} value={country.name}>{country.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${idPrefix}city`} className={FIELD_LABEL}>
              {t('form.fields.city')} <span className="text-red-500">*</span>
            </label>
            <select
              ref={fieldRefs.city}
              id={`${idPrefix}city`}
              value={fields.selectedCity}
              onChange={fields.handleCityChange}
              className={selectClasses(fieldError, 'city')}
              disabled={!fields.selectedCountry}
            >
              <option value="">{t('form.placeholders.selectCity')}</option>
              {fields.availableCities.map(city => (
                <option key={city.name} value={city.name}>{city.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor={`${idPrefix}address`} className={FIELD_LABEL}>{t('form.fields.address')}</label>
          <input
            id={`${idPrefix}address`}
            name="address"
            type="text"
            value={fields.formData.address}
            onChange={fields.handleChange}
            maxLength={200}
            className={PLAIN_INPUT}
            placeholder={t('form.placeholders.address')}
          />
        </div>

        {fields.selectedCity && <MapPinField fields={fields} />}
      </div>
    </Animated>
  );
};

export default LocationSection;
