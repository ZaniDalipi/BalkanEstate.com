import React, { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPinIcon } from '@/src/shared/icons';
import type { ListingFields } from '../../hooks/useListingFields';
import { hasPin } from '../../../domain/listingForm';

const MapLocationPicker = lazy(() => import('@/src/features/seller/MapLocationPicker.lazy'));

/** "Pin on map", then the map picker that places the listing (shown once a city is chosen). */
const MapPinField: React.FC<{ fields: ListingFields }> = ({ fields }) => {
  const { t } = useTranslation('businessDirectory');
  const { lat, lng, formData } = fields;
  if (!fields.showMap) {
    return (
      <button
        type="button"
        onClick={() => fields.setShowMap(true)}
        className="flex items-center gap-2 w-full py-3 px-4 border-2 border-dashed border-primary/30 rounded-xl text-primary font-medium hover:bg-primary/5 hover:border-primary/50 transition-all text-sm"
      >
        <MapPinIcon className="w-4 h-4" />
        {t('form.pinOnMap')}
      </button>
    );
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-neutral-700">{t('form.fields.pinLocation')}</label>
        {hasPin(lat, lng) && (
          <span className="text-xs text-emerald-600 font-medium bg-emerald-50 px-2 py-1 rounded-full">{t('form.locationSet')}</span>
        )}
      </div>
      <div className="rounded-xl overflow-hidden border border-neutral-200">
        <Suspense fallback={
          <div className="h-[300px] bg-neutral-100 flex items-center justify-center">
            <div className="flex items-center gap-2 text-neutral-400">
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span className="text-sm">{t('form.loadingMap')}</span>
            </div>
          </div>
        }>
          <MapLocationPicker
            lat={lat || 41.9981}
            lng={lng || 21.4254}
            address={formData.address || ''}
            zoom={lat !== 0 ? 15 : 8}
            country={formData.country}
            city={formData.city}
            onLocationChange={fields.handleMapLocationChange}
            onAddressChange={fields.handleMapAddressChange}
            autoDetectLocation={lat === 0 && lng === 0}
          />
        </Suspense>
      </div>
    </div>
  );
};

export default MapPinField;
