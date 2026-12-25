import React from 'react';
import { useTranslation } from 'react-i18next';
import type { MeasurementDTO as SavedMeasurement } from '../../../data/measurement/measurementApi';
import type { MyMeasurementsState } from './useMyMeasurements';

/** Renaming a measurement: name and address, Cancel and Save. */
export const MeasurementEditForm: React.FC<{ measurement: SavedMeasurement; state: MyMeasurementsState }> = ({ measurement, state }) => {
  const { t } = useTranslation(['common', 'account']);
  const { editName, setEditName, editAddress, setEditAddress, handleCancelEdit, handleSaveEdit } = state;
  return (
    <div className="space-y-2" onClick={e => e.stopPropagation()}>
      <input
        type="text"
        value={editName}
        onChange={(e) => setEditName(e.target.value)}
        placeholder={t('common:measurements.form.namePlaceholder')}
        className="w-full px-2 py-1.5 text-sm border rounded focus:ring-2 focus:ring-blue-500"
      />
      <input
        type="text"
        value={editAddress}
        onChange={(e) => setEditAddress(e.target.value)}
        placeholder={t('common:measurements.form.addressPlaceholder')}
        className="w-full px-2 py-1.5 text-sm border rounded focus:ring-2 focus:ring-blue-500"
      />
      <div className="flex gap-2">
        <button onClick={handleCancelEdit} className="flex-1 px-2 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200">{t('common:cancel')}</button>
        <button onClick={() => handleSaveEdit(measurement.id)} className="flex-1 px-2 py-1 text-xs rounded bg-primary text-white hover:bg-primary">{t('common:save')}</button>
      </div>
    </div>
  );
};
