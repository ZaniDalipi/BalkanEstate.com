import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { UseMapComponentReturn } from '../useMapComponent';

/** Shown when Google Maps takes too long to load: offers the other map. */
export const MapLoadingTimeout: React.FC<{
  t: UseMapComponentReturn['t'];
  onFallback: () => void;
}> = ({ t, onFallback }) => (
  <div className="w-full h-full flex items-center justify-center bg-gray-100">
    <div className="text-center p-6 max-w-md">
      <SoftIcon name="clock" className="w-12 h-12 mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('search:map.loadingTimeout', 'Map Taking Too Long')}</h3>
      <p className="text-gray-500 text-sm mb-4">
        {t('search:map.loadingTimeoutDesc', 'The map is taking longer than expected. This might be due to a slow connection.')}
      </p>
      <button
        onClick={onFallback}
        className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors"
      >
        {t('search:map.useAlternative', 'Use Alternative Map')}
      </button>
    </div>
  </div>
);
