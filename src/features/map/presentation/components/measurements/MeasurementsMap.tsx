import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { SoftIcon } from '@/src/shared/illustrations';
import type { MeasurementDTO as SavedMeasurement } from '../../../data/measurement/measurementApi';
import { measurementsCenter } from '../../../domain/measurementView';
import { FitBoundsToMeasurements } from './FitBoundsToMeasurements';
import { MeasurementOnMap } from './MeasurementOnMap';

interface Props {
  measurements: SavedMeasurement[];
  selectedMeasurement: string | null;
  setSelectedMeasurement: (id: string | null) => void;
}

/** The satellite map with every measurement, framing all of them or the selected one. */
export const MeasurementsMap: React.FC<Props> = ({ measurements, selectedMeasurement, setSelectedMeasurement }) => {
  const { t } = useTranslation(['common', 'account']);
  // Calculate map center from all measurements
  const mapCenter = useMemo(() => measurementsCenter(measurements), [measurements]);
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden" style={{ height: '500px' }}>
      <div className="bg-gray-100 px-3 py-2 border-b flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700 inline-flex items-center gap-1.5"><SoftIcon name="pin" className="w-5 h-5" /> {t('common:measurements.allMeasurements')}</span>
        {selectedMeasurement && (
          <button
            onClick={() => setSelectedMeasurement(null)}
            className="text-xs text-blue-600 hover:underline"
          >
            {t('common:measurements.showAll')}
          </button>
        )}
      </div>
      <MapContainer
        center={mapCenter}
        zoom={10}
        style={{ height: 'calc(100% - 40px)', width: '100%' }}
        scrollWheelZoom={true}
        zoomControl={true}
      >
        <TileLayer
          url="https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
          attribution="&copy; Google"
          maxZoom={21}
        />
        <FitBoundsToMeasurements measurements={measurements} selectedId={selectedMeasurement} />


      {/* Render all measurements */}
      {measurements.map((measurement, index) => (
        <MeasurementOnMap
          key={measurement.id}
          measurement={measurement}
          index={index}
          selectedMeasurement={selectedMeasurement}
          setSelectedMeasurement={setSelectedMeasurement}
        />
      ))}
      </MapContainer>
    </div>
  );
};
