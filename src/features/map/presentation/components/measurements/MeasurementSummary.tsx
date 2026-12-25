import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatMeasureArea, formatMeasureDistance } from '../../../domain/measureMath';
import type { MeasurementDTO as SavedMeasurement } from '../../../data/measurement/measurementApi';
import type { MyMeasurementsState } from './useMyMeasurements';

/** The number, name, kind and size of a measurement, with view, edit and delete. */
export const MeasurementSummary: React.FC<{ measurement: SavedMeasurement; index: number; state: MyMeasurementsState }> = ({ measurement, index, state }) => {
  const { t } = useTranslation(['common', 'account']);
  const { selectedMeasurement, setSelectedMeasurement, handleEdit, setDeletingId } = state;
  return (
    <div className="flex items-center gap-3">
      {/* Number badge */}
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${
        selectedMeasurement === measurement.id ? 'bg-green-500' : 'bg-blue-600'
      }`}>
        {index + 1}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-800 text-sm truncate">{measurement.name}</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
            measurement.type === 'area' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
          }`}>
            {measurement.type === 'area' ? t('common:measurements.typeArea') : t('common:measurements.typeDistShort')}
          </span>
        </div>
        <div className="text-xs text-gray-500 mt-0.5">
          {measurement.type === 'area'
            ? formatMeasureArea(measurement.area || 0)
            : formatMeasureDistance(measurement.distance || 0)
          }
          {measurement.address && <span className="ml-2">• {measurement.address}</span>}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
        <button
          onClick={() => setSelectedMeasurement(measurement.id)}
          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
          title={t('common:measurements.viewOnMap')}
        >
          <SoftIcon name="target" className="w-5 h-5" />
        </button>
        <button
          onClick={() => handleEdit(measurement)}
          className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded"
          title={t('common:edit')}
        >
          <SoftIcon name="pencil" className="w-5 h-5" />
        </button>
        <button
          onClick={() => setDeletingId(measurement.id)}
          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
          title={t('common:delete')}
        >
          <SoftIcon name="trash" className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
