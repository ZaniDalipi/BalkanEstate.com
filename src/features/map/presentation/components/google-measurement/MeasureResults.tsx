import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatMeasureDistance, formatMeasureArea } from '../../../domain/measureMath';
import type { GoogleMapMeasurementProps } from './googleMeasurementProps';

/** The running area and perimeter, or distance, and the points placed (nothing before the first point). */
export const MeasureResults: React.FC<Pick<GoogleMapMeasurementProps, 'measurementMode' | 'measurementPoints' | 'measurementDistance' | 'measurementArea' | 'measurementPerimeter'>> = ({
  measurementMode,
  measurementPoints,
  measurementDistance,
  measurementArea,
  measurementPerimeter,
}) => {
  const { t } = useTranslation(['search', 'common']);

  if (measurementPoints.length < 1) return null;

  return (
    <div className="space-y-2 mb-3 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
      {measurementMode === 'area' && measurementPoints.length >= 3 && (
        <>
          <div className="flex justify-between items-center">
            <span className="text-xs text-gray-600">{t('search:ui.googleMapMeasurement.area2', 'Area:')}</span>
            <span className="font-bold text-emerald-600">{formatMeasureArea(measurementArea)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-gray-600">{t('search:ui.googleMapMeasurement.perimeter', 'Perimeter:')}</span>
            <span className="font-semibold text-gray-700">{formatMeasureDistance(measurementPerimeter)}</span>
          </div>
        </>
      )}
      {measurementMode === 'distance' && measurementPoints.length >= 2 && (
        <div className="flex justify-between items-center">
          <span className="text-xs text-gray-600">{t('search:ui.googleMapMeasurement.distance2', 'Distance:')}</span>
          <span className="font-bold text-emerald-600">{formatMeasureDistance(measurementDistance)}</span>
        </div>
      )}
      <div className="text-[10px] text-gray-400">
        {measurementPoints.length} point{measurementPoints.length !== 1 ? 's' : ''} placed
      </div>
    </div>
  );
};
