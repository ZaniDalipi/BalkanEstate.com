import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SaveDialogProps } from './googleMeasurementProps';

/** Name (required), location and notes. */
export const SaveDialogFields: React.FC<Pick<SaveDialogProps, 'measurementName' | 'setMeasurementName' | 'measurementAddress' | 'setMeasurementAddress' | 'measurementNotes' | 'setMeasurementNotes'>> = ({
  measurementName,
  setMeasurementName,
  measurementAddress,
  setMeasurementAddress,
  measurementNotes,
  setMeasurementNotes,
}) => {
  const { t } = useTranslation(['search', 'common']);

  return (
    <>
      {/* Name field */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          {t('search:map.measurementName', 'Name')} <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={measurementName}
          onChange={(e) => setMeasurementName(e.target.value)}
          placeholder={t('search:map.measurementNamePlaceholder', 'e.g., Garden plot, Building lot...')}
          className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
          autoFocus
        />
      </div>

      {/* Address/Location field */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          {t('search:map.measurementLocation', 'Location / Address')}
        </label>
        <input
          type="text"
          value={measurementAddress}
          onChange={(e) => setMeasurementAddress(e.target.value)}
          placeholder={t('search:map.measurementLocationPlaceholder', 'e.g., Near Lake Ohrid, Albania...')}
          className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
        />
      </div>

      {/* Notes field */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          {t('search:map.measurementNotes', 'Notes')}
        </label>
        <textarea
          value={measurementNotes}
          onChange={(e) => setMeasurementNotes(e.target.value)}
          placeholder={t('search:map.measurementNotesPlaceholder', 'Any additional details...')}
          rows={3}
          className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
        />
      </div>
    </>
  );
};
