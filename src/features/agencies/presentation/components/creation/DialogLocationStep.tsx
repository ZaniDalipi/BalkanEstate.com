import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { Required, FieldError } from './DialogFieldParts';
import { BALKAN_LOCATIONS } from '@/src/shared/geo/balkanLocations';
import { MapLocationPicker } from '@/src/features/seller';
import type { AgencyCreationDialog } from '../../hooks/creation/useAgencyCreationDialog';
import { dialogInputClass, DIALOG_LABEL as labelCls } from './dialogStyles';

/** Step 2: country and city, then the office pinned on the map and its street address. */
const DialogLocationStep: React.FC<{ dialog: AgencyCreationDialog }> = ({ dialog }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { formData, set, isCreating, fieldErrors, availableCities, selectedCityData, handleMapLocationChange, handleMapAddressChange } = dialog;
  const inputCls = (field: string) => dialogInputClass(fieldErrors, field);

  return (
    <div className="space-y-5">
      {/* Country + City */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>{t('agents:agencyCreation.fields.country', 'Country')} <Required /></label>
          <div className="relative">
            <select
              value={formData.country}
              onChange={e => set('country', e.target.value)}
              className={`${inputCls('country')} appearance-none pr-8`}
              disabled={isCreating}
            >
              <option value="">{t('agents:agencyCreation.placeholders.selectCountry', 'Select a country')}</option>
              {BALKAN_LOCATIONS.map(c => (
                <option key={c.code} value={c.name}>{c.name}</option>
              ))}
            </select>
            <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
          <FieldError field="country" fieldErrors={fieldErrors} />
        </div>
        <div>
          <label className={labelCls}>{t('agents:agencyCreation.fields.city', 'City')} <Required /></label>
          <div className="relative">
            <select
              value={formData.city}
              onChange={e => set('city', e.target.value)}
              className={`${inputCls('city')} appearance-none pr-8`}
              disabled={isCreating || !formData.country}
            >
              <option value="">
                {formData.country ? t('agents:agencyCreation.placeholders.selectCity', 'Select a city') : t('agents:agencyCreation.placeholders.selectCountryFirst', 'Select country first')}
              </option>
              {availableCities.map(c => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
            <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
          <FieldError field="city" fieldErrors={fieldErrors} />
        </div>
      </div>

      {/* Interactive map — shown once a city is selected (matches listing form behaviour) */}
      {formData.city && selectedCityData && (
        <div>
          <label className={labelCls}>{t('agents:agencyCreation.fields.pinLocation', 'Pin Exact Location')}</label>
          <p className="text-xs text-gray-400 mb-2">
            {t('agents:agencyCreation.hints.pinLocation', 'Drag the marker or click the map to set your office\'s precise position. The street address below will update automatically.')}
          </p>
          <div className="rounded-xl overflow-hidden border border-gray-200 shadow-sm">
            <MapLocationPicker
              lat={formData.lat || selectedCityData.lat}
              lng={formData.lng || selectedCityData.lng}
              address={formData.address || `${formData.city}, ${formData.country}`}
              zoom={13}
              country={formData.country}
              city={formData.city}
              cityLat={selectedCityData.lat}
              cityLng={selectedCityData.lng}
              onLocationChange={handleMapLocationChange}
              onAddressChange={handleMapAddressChange}
            />
          </div>
        </div>
      )}

      {/* Street Address — auto-filled by map, also editable manually */}
      <div>
        <label className={labelCls}>{t('agents:agencyCreation.fields.streetAddress', 'Street Address')}</label>
        <input
          type="text"
          value={formData.address}
          onChange={e => set('address', e.target.value)}
          placeholder={t('agents:agencyCreation.placeholders.streetAddress', 'e.g., 123 Main Street, Building A')}
          className={inputCls('address')}
          disabled={isCreating}
        />
        <p className="text-xs text-gray-400 mt-1">
          {t('agents:agencyCreation.hints.streetAddress', 'Auto-filled from the map above, or type manually. Include building number, street name, and any suite/floor.')}
        </p>
      </div>
    </div>
  );
};

export default DialogLocationStep;
