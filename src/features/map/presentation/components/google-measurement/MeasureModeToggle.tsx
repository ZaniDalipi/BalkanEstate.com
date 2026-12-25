import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { GoogleMapMeasurementProps } from './googleMeasurementProps';

/** Area or distance; switching starts over. */
export const MeasureModeToggle: React.FC<Pick<GoogleMapMeasurementProps, 'measurementMode' | 'setMeasurementMode' | 'setMeasurementPoints'>> = ({
  measurementMode,
  setMeasurementMode,
  setMeasurementPoints,
}) => {
  const { t } = useTranslation(['search', 'common']);

  return (
    <div className="flex gap-1 mb-3 p-1 bg-gray-100 rounded-lg">
      <button
        onClick={() => { setMeasurementMode('area'); setMeasurementPoints([]); }}
        className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
          measurementMode === 'area' ? 'bg-white shadow text-emerald-600' : 'text-gray-600 hover:bg-white/50'
        }`}
      >
        <SoftIcon name="area" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.googleMapMeasurement.area', 'Area')}
      </button>
      <button
        onClick={() => { setMeasurementMode('distance'); setMeasurementPoints([]); }}
        className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
          measurementMode === 'distance' ? 'bg-white shadow text-emerald-600' : 'text-gray-600 hover:bg-white/50'
        }`}
      >
        <SoftIcon name="pin" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.googleMapMeasurement.distance', 'Distance')}
      </button>
    </div>
  );
};
