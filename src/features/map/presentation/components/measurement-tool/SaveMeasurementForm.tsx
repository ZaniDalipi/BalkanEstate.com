import React from 'react';
import { useTranslation } from 'react-i18next';

interface SaveMeasurementFormProps {
  measurementName: string;
  setMeasurementName: (value: string) => void;
  address: string;
  setAddress: (value: string) => void;
  notes: string;
  setNotes: (value: string) => void;
}

/** The save dialog's name, location and notes. */
export const SaveMeasurementForm: React.FC<SaveMeasurementFormProps> = ({ measurementName, setMeasurementName, address, setAddress, notes, setNotes }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('search:ui.measurementTool.name', 'Name')}</label>
        <input
          type="text"
          value={measurementName}
          onChange={(e) => setMeasurementName(e.target.value)}
          placeholder={t('search:ui.measurementTool.eGMyPropertyPlot', 'e.g., My Property Plot')}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          autoFocus
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('search:ui.measurementTool.location', 'Location')}</label>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder={t('search:ui.measurementTool.eG123MainStreet', 'e.g., 123 Main Street, City')}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('search:ui.measurementTool.notesOptional', 'Notes (optional)')}</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t('search:ui.measurementTool.addAnyNotesAboutThis', 'Add any notes about this measurement...')}
          rows={2}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
        />
      </div>
    </div>
  );
};
