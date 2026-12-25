import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SaveDialogProps } from './googleMeasurementProps';

/** Cancel, and Save to Profile (or the saving and limit states). */
export const SaveDialogActions: React.FC<Pick<SaveDialogProps, 'handleSaveMeasurementToBackend' | 'isAuthenticated' | 'setShowSaveModal' | 'setPendingMeasurement' | 'savingMeasurement' | 'measurementName' | 'setMeasurementSaveError' | 'isAtMeasurementLimit'>> = ({
  handleSaveMeasurementToBackend,
  isAuthenticated,
  setShowSaveModal,
  setPendingMeasurement,
  savingMeasurement,
  measurementName,
  setMeasurementSaveError,
  isAtMeasurementLimit,
}) => {
  const { t } = useTranslation(['search', 'common']);

  return (
    <div className="px-5 py-4 bg-gray-50 flex items-center justify-end gap-3">
      <button
        onClick={() => {
          setShowSaveModal(false);
          setPendingMeasurement(null);
          setMeasurementSaveError(null);
        }}
        className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-gray-800 transition-colors"
      >
        {t('common:cancel', 'Cancel')}
      </button>
      <button
        onClick={handleSaveMeasurementToBackend}
        disabled={!measurementName.trim() || savingMeasurement || (isAuthenticated && isAtMeasurementLimit)}
        className="px-5 py-2.5 text-sm font-bold rounded-xl bg-primary hover:bg-primary-dark text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
      >
        {savingMeasurement ? (
          <>
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            <span>{t('common:saving', 'Saving...')}</span>
          </>
        ) : isAtMeasurementLimit && isAuthenticated ? (
          <>
            <SoftIcon name="lock" className="w-5 h-5" />
            <span>{t('search:map.limitReached', 'Limit Reached')}</span>
          </>
        ) : (
          <>
            <SoftIcon name="save" className="w-5 h-5" />
            <span>{t('search:map.saveToProfile', 'Save to Profile')}</span>
          </>
        )}
      </button>
    </div>
  );
};
