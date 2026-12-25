import React from 'react';
import { useTranslation } from 'react-i18next';
import type { MeasurementDTO as SavedMeasurement } from '../../../data/measurement/measurementApi';
import type { MyMeasurementsState } from './useMyMeasurements';

/** Asks before deleting; both buttons wait while it is sent. */
export const MeasurementDeleteConfirm: React.FC<{ measurement: SavedMeasurement; state: MyMeasurementsState }> = ({ measurement, state }) => {
  const { t } = useTranslation(['common', 'account']);
  const { setDeletingId, isDeleting, handleDelete } = state;
  return (
    <div className="text-center py-2" onClick={e => e.stopPropagation()}>
      <p className="text-xs text-gray-600 mb-2">{t('common:measurements.deleteConfirmation', { name: measurement.name })}</p>
      <div className="flex gap-2 justify-center">
        <button onClick={() => setDeletingId(null)} disabled={isDeleting} className="px-3 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-50">{t('common:cancel')}</button>
        <button onClick={() => handleDelete(measurement.id)} disabled={isDeleting} className="px-3 py-1 text-xs rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">{isDeleting ? t('common:measurements.deleting') : t('common:delete')}</button>
      </div>
    </div>
  );
};
