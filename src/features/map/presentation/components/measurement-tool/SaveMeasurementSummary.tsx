import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatMeasureArea as formatArea, formatMeasureDistance as formatDistance } from '../../../domain/measureMath';

interface SaveMeasurementSummaryProps {
  pointCount: number;
  isPolygonClosed: boolean;
  totalDistance: number;
  perimeter: number;
  area: number;
}

/** Measurement summary in the save dialog: type, points, length and area. */
export const SaveMeasurementSummary: React.FC<SaveMeasurementSummaryProps> = ({ pointCount, isPolygonClosed, totalDistance, perimeter, area }) => {
  const { t } = useTranslation();
  return (
    <div className="bg-gray-50 rounded-lg p-3 mb-4">
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-500">{t('search:ui.measurementTool.type', 'Type:')}</span>
        <span className="font-medium">{isPolygonClosed
          ? <><SoftIcon name="area" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.measurementTool.area2', 'Area')}</>
          : <><SoftIcon name="ruler" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.measurementTool.distance', 'Distance')}</>}</span>
      </div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-500">{t('search:ui.measurementTool.points', 'Points:')}</span>
        <span className="font-medium">{pointCount}</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-gray-500">{isPolygonClosed ? t('search:ui.measurementTool.perimeter', 'Perimeter:') : t('search:ui.measurementTool.distance2', 'Distance:')}</span>
        <span className="font-medium text-blue-600">{formatDistance(isPolygonClosed ? perimeter : totalDistance)}</span>
      </div>
      {isPolygonClosed && (
        <div className="flex justify-between text-sm mt-1">
          <span className="text-gray-500">{t('search:ui.measurementTool.area', 'Area:')}</span>
          <span className="font-semibold text-green-600">{formatArea(area)}</span>
        </div>
      )}
    </div>
  );
};
