import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { calculateDistance, formatMeasureDistance as formatDistance } from '../../../domain/measureMath';
import { firstPointActiveIcon, firstPointIcon, measurementIcon } from './measurementIcons';
import type { MeasurementPoint } from './measurementToolTypes';

interface MeasurementPointMarkersProps {
  points: MeasurementPoint[];
  isPolygonClosed: boolean;
  isNearFirstPoint: boolean;
  handleClosePolygon: () => void;
}

/** Point markers, each with its coordinates and the distance from the one before. */
export const MeasurementPointMarkers: React.FC<MeasurementPointMarkersProps> = ({ points, isPolygonClosed, isNearFirstPoint, handleClosePolygon }) => {
  const { t } = useTranslation();
  return (
    <>
    {points.map((point, index) => {
      // First point gets special icon (green, and pulsing when cursor is near)
      const isFirstPoint = index === 0;
      const showActiveFirstPoint = isFirstPoint && !isPolygonClosed && points.length >= 3 && isNearFirstPoint;
      const icon = isFirstPoint && !isPolygonClosed && points.length >= 3
        ? (showActiveFirstPoint ? firstPointActiveIcon : firstPointIcon)
        : measurementIcon;

      return (
        <Marker
          key={`point-${index}`}
          position={[point.lat, point.lng]}
          icon={icon}
          eventHandlers={isFirstPoint && !isPolygonClosed && points.length >= 3 ? {
            click: (e) => {
              e.originalEvent.stopPropagation();
              handleClosePolygon();
            }
          } : undefined}
        >
          <Popup>
            <div className="text-xs">
              <strong>{isFirstPoint && points.length >= 3 && !isPolygonClosed
                ? <><SoftIcon name="target" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.measurementTool.startPointClickToClose', 'Start Point (click to close)')}</>
                : `Point ${index + 1}`}</strong>
              <br />
              {point.lat.toFixed(6)}, {point.lng.toFixed(6)}
              {index > 0 && (
                <>
                  <br />
                  <span className="text-gray-500">
                    {formatDistance(calculateDistance(points[index - 1], point))} {t('search:ui.measurementTool.fromPrev', 'from prev')}
                  </span>
                </>
              )}
            </div>
          </Popup>
        </Marker>
      );
    })}
    </>
  );
};
