import React from 'react';
import { useTranslation } from 'react-i18next';
import { Polygon, Polyline, Marker, Popup } from 'react-leaflet';
import { SoftIcon } from '@/src/shared/illustrations';
import type { MeasurementDTO as SavedMeasurement } from '../../../data/measurement/measurementApi';
import { formatMeasureArea, formatMeasureDistance } from '../../../domain/measureMath';
import { averagePoint } from '../../../domain/measurementView';
import { createMeasurementIcon } from './measurementIcon';

interface Props {
  measurement: SavedMeasurement;
  index: number;
  selectedMeasurement: string | null;
  setSelectedMeasurement: (id: string | null) => void;
}

/** A measurement on the map: its shape and a numbered marker with a popup; a click selects it (again: clears). */
export const MeasurementOnMap: React.FC<Props> = ({ measurement, index, selectedMeasurement, setSelectedMeasurement }) => {
  const { t } = useTranslation(['common', 'account']);
  const isSelected = selectedMeasurement === measurement.id;
  const color = isSelected ? '#10B981' : '#0252CD';
  const opacity = selectedMeasurement && !isSelected ? 0.3 : 1;

  // Calculate center for marker
  const [centerLat, centerLng] = averagePoint(measurement.points);

  return (
    <>
      {/* Polygon or Polyline */}
      {measurement.type === 'area' ? (
        <Polygon
          positions={measurement.points.map(p => [p.lat, p.lng] as [number, number])}
          pathOptions={{
            color,
            weight: isSelected ? 4 : 2,
            fillColor: color,
            fillOpacity: isSelected ? 0.35 : 0.15,
            opacity,
          }}
          eventHandlers={{
            click: () => setSelectedMeasurement(isSelected ? null : measurement.id),
          }}
        />
      ) : (
        <Polyline
          positions={measurement.points.map(p => [p.lat, p.lng] as [number, number])}
          pathOptions={{
            color,
            weight: isSelected ? 4 : 2,
            opacity,
          }}
          eventHandlers={{
            click: () => setSelectedMeasurement(isSelected ? null : measurement.id),
          }}
        />
      )}

      {/* Center marker with number */}
      <Marker
        position={[centerLat, centerLng]}
        icon={createMeasurementIcon(index, isSelected)}
        eventHandlers={{
          click: () => setSelectedMeasurement(isSelected ? null : measurement.id),
        }}
      >
        <Popup>
          <div className="min-w-[160px] p-2">
            <div className="font-semibold text-gray-900 text-sm mb-1.5 leading-tight">
              {measurement.name}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                measurement.type === 'area'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-blue-100 text-blue-700'
              }`}>
                <SoftIcon name={measurement.type === 'area' ? 'area' : 'ruler'} className="w-4 h-4" />
                {measurement.type === 'area' ? t('common:measurements.typeArea') : t('common:measurements.typeDistance')}
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-gray-100">
              <div className="text-sm font-bold text-gray-800">
                {measurement.type === 'area'
                  ? formatMeasureArea(measurement.area || 0)
                  : formatMeasureDistance(measurement.distance || 0)
                }
              </div>
              {measurement.address && (
                <div className="text-xs text-gray-500 mt-1 truncate">
                  <SoftIcon name="pin" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{measurement.address}
                </div>
              )}
            </div>
          </div>
        </Popup>
      </Marker>
    </>
  );
};
