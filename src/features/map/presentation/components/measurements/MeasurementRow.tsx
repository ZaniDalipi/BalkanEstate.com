import React from 'react';
import type { MeasurementDTO as SavedMeasurement } from '../../../data/measurement/measurementApi';
import type { MyMeasurementsState } from './useMyMeasurements';
import { MeasurementEditForm } from './MeasurementEditForm';
import { MeasurementDeleteConfirm } from './MeasurementDeleteConfirm';
import { MeasurementSummary } from './MeasurementSummary';

interface Props { measurement: SavedMeasurement; index: number; state: MyMeasurementsState }

/** A measurement in the list (a click selects it, again: clears), being renamed or deleted. */
export const MeasurementRow: React.FC<Props> = ({ measurement, index, state }) => {
  const { selectedMeasurement, setSelectedMeasurement, editingId, deletingId } = state;
  return (
    <div
        className={`bg-white border rounded-xl p-3 transition cursor-pointer ${
        selectedMeasurement === measurement.id
          ? 'border-green-500 ring-2 ring-green-200'
          : 'border-gray-200 hover:border-gray-300'
      }`}
      onClick={() => setSelectedMeasurement(
        selectedMeasurement === measurement.id ? null : measurement.id
      )}
    >
      {editingId === measurement.id ? (
        <MeasurementEditForm measurement={measurement} state={state} />
      ) : deletingId === measurement.id ? (
        <MeasurementDeleteConfirm measurement={measurement} state={state} />
      ) : (
        <MeasurementSummary measurement={measurement} index={index} state={state} />
      )}
    </div>
  );
};
