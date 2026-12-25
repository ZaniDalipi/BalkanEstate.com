import React from 'react';
import { useTranslation } from 'react-i18next';
import { XCircleIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatMeasureDistance, formatMeasureArea } from '../../../domain/measureMath';
import type { SaveDialogProps } from './googleMeasurementProps';

/** The save dialog's title, the measured size and the close button. */
export const SaveDialogHeader: React.FC<Pick<SaveDialogProps, 'setShowSaveModal' | 'pendingMeasurement' | 'setPendingMeasurement'>> = ({
  setShowSaveModal,
  pendingMeasurement,
  setPendingMeasurement,
}) => {
  const { t } = useTranslation(['search', 'common']);

  return (
    <div className="px-5 py-4 bg-primary text-white">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SoftIcon name="ruler" className="w-7 h-7" />
          <div>
            <h3 className="font-bold text-lg">{t('search:map.saveMeasurement', 'Save Measurement')}</h3>
            <p className="text-xs text-white/80">
              {pendingMeasurement.mode === 'area'
                ? formatMeasureArea(pendingMeasurement.area)
                : formatMeasureDistance(pendingMeasurement.distance)}
            </p>
          </div>
        </div>
        <button
          onClick={() => { setShowSaveModal(false); setPendingMeasurement(null); }}
          className="p-1 rounded-full hover:bg-white/20 transition-colors"
        >
          <XCircleIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
