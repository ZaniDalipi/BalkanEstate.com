import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { GoogleMapMeasurementProps } from './googleMeasurementProps';

/** Undo, Save (signed in) or Keep (visitor), and New. */
export const MeasureActions: React.FC<Pick<GoogleMapMeasurementProps, 'measurementMode' | 'measurementPoints' | 'setMeasurementPoints' | 'handleOpenSaveModal' | 'handleQuickSave' | 'isAuthenticated'>> = ({
  measurementMode,
  measurementPoints,
  setMeasurementPoints,
  handleOpenSaveModal,
  handleQuickSave,
  isAuthenticated,
}) => {
  const { t } = useTranslation(['search', 'common']);

  return (
    <div className="flex gap-2 mb-3">
      <button
        onClick={() => setMeasurementPoints(prev => prev.slice(0, -1))}
        disabled={measurementPoints.length === 0}
        className="flex-1 py-2 text-xs font-semibold rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {t('search:ui.googleMapMeasurement.undo', '↩️ Undo')}
      </button>
      {isAuthenticated ? (
        <button
          onClick={handleOpenSaveModal}
          disabled={measurementPoints.length < 2 || (measurementMode === 'area' && measurementPoints.length < 3)}
          className="flex-1 py-2 text-xs font-semibold rounded-lg bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <SoftIcon name="save" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.googleMapMeasurement.save', 'Save')}
        </button>
      ) : (
        <button
          onClick={handleQuickSave}
          disabled={measurementPoints.length < 2 || (measurementMode === 'area' && measurementPoints.length < 3)}
          className="flex-1 py-2 text-xs font-semibold rounded-lg bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <SoftIcon name="save" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.googleMapMeasurement.keep', 'Keep')}
        </button>
      )}
      <button
        onClick={() => setMeasurementPoints([])}
        disabled={measurementPoints.length === 0}
        className="flex-1 py-2 text-xs font-semibold rounded-lg bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <SoftIcon name="trash" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.googleMapMeasurement.new', 'New')}
      </button>
    </div>
  );
};
