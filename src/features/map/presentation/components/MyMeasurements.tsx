import React from 'react';
import { useMyMeasurements } from './measurements/useMyMeasurements';
import { MeasurementsHeader } from './measurements/MeasurementsHeader';
import { MeasurementsEmpty } from './measurements/MeasurementsEmpty';
import { MeasurementsMap } from './measurements/MeasurementsMap';
import { MeasurementRow } from './measurements/MeasurementRow';

interface MyMeasurementsProps {
  userId: string;
}

/** The account's measurements tab: usage, then the saved measurements on a map and in a list. */
const MyMeasurements: React.FC<MyMeasurementsProps> = () => {
  const state = useMyMeasurements();
  const { measurements, isLoading, error, maxAllowed, isPro, selectedMeasurement, setSelectedMeasurement } = state;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-blue"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <MeasurementsHeader measurements={measurements} maxAllowed={maxAllowed} isPro={isPro} />

      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Empty state */}
      {measurements.length === 0 && !error && (
        <MeasurementsEmpty />
      )}

      {/* Map + List View */}
      {measurements.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <MeasurementsMap
            measurements={measurements}
            selectedMeasurement={selectedMeasurement}
            setSelectedMeasurement={setSelectedMeasurement}
          />

          {/* Measurements list */}
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {measurements.map((measurement, index) => (
              <MeasurementRow key={measurement.id} measurement={measurement} index={index} state={state} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MyMeasurements;
