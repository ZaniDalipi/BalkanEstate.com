import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatMeasureArea as formatArea, formatMeasureDistance as formatDistance } from '../../../domain/measureMath';

interface MeasurementReadoutProps {
  pointCount: number;
  isPolygonClosed: boolean;
  totalDistance: number;
  perimeter: number;
  area: number;
  previewDistance: number;
}

/** Measurements display - compact: points, length, the distance to the cursor, the area. */
export const MeasurementReadout: React.FC<MeasurementReadoutProps> = ({ pointCount, isPolygonClosed, totalDistance, perimeter, area, previewDistance }) => {
  const { t } = useTranslation();
  if (pointCount <= 0) return null;
  return (
    <div className="space-y-1 mb-2 text-xs">
      <div className="flex justify-between">
        <span className="text-gray-500">{t('search:ui.measurementTool.pts', 'Pts:')} {pointCount}</span>
        <span className="font-medium text-blue-600">
          {formatDistance(isPolygonClosed ? perimeter : totalDistance)}
        </span>
      </div>

      {!isPolygonClosed && previewDistance > 0 && (
        <div className="flex justify-between text-gray-400">
          <span>{t('search:ui.measurementTool.cursor', '+cursor:')}</span>
          <span>{formatDistance(previewDistance)}</span>
        </div>
      )}

      {isPolygonClosed && (
        <div className="flex justify-between">
          <span className="text-gray-500">{t('search:ui.measurementTool.area', 'Area:')}</span>
          <span className="font-semibold text-green-600">{formatArea(area)}</span>
        </div>
      )}
    </div>
  );
};
