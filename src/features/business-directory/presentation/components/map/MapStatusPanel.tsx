import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

export type MapStatus = 'error' | 'loading' | 'geocoding' | 'empty';

/** What the map area shows instead of the map: an error, progress, or that nothing can be placed. */
const MapStatusPanel: React.FC<{ status: MapStatus }> = ({ status }) => {
  const { t } = useTranslation('businessDirectory');
  if (status === 'loading' || status === 'geocoding') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-neutral-100 rounded-2xl">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-neutral-500 mt-3 text-sm">
            {status === 'loading' ? t('map.loading', 'Loading map...') : t('map.geocoding', 'Locating businesses...')}
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="w-full h-full flex items-center justify-center bg-neutral-100 rounded-2xl">
      <div className="text-center p-6">
        <SoftIcon name="pin" className="block w-12 h-12 mx-auto mb-3" />
        {status === 'error' ? (
          <p className="text-neutral-600 font-medium">{t('map.loadError', 'Could not load map')}</p>
        ) : (
          <>
            <p className="text-neutral-600 font-medium">{t('map.noLocations', 'No locations to display')}</p>
            <p className="text-neutral-400 text-sm mt-1">{t('map.noLocationsHint', 'Businesses with addresses will appear here on the map')}</p>
          </>
        )}
      </div>
    </div>
  );
};

export default MapStatusPanel;
