import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatMeasureDistance } from '../../../domain/measureMath';
import type { SaveDialogProps } from './googleMeasurementProps';

/** What is being saved, how many saved measurements the plan allows, and the last error. */
export const SaveDialogStatus: React.FC<Pick<SaveDialogProps, 'isAuthenticated' | 'pendingMeasurement' | 'measurementSaveError' | 'measurementCount' | 'measurementMaxAllowed' | 'measurementIsPro' | 'isAtMeasurementLimit'>> = ({
  isAuthenticated,
  pendingMeasurement,
  measurementSaveError,
  measurementCount,
  measurementMaxAllowed,
  measurementIsPro,
  isAtMeasurementLimit,
}) => {
  const { t } = useTranslation(['search', 'common']);

  return (
    <>
      {/* Measurement details */}
      <div className="p-3 bg-indigo-50 rounded-xl">
        <div className="flex items-center gap-3 text-sm">
          <span className="text-indigo-600 font-semibold">{pendingMeasurement.mode === 'area'
            ? <><SoftIcon name="area" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.googleMapMeasurement.area', 'Area')}</>
            : <><SoftIcon name="pin" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:ui.googleMapMeasurement.distance', 'Distance')}</>}</span>
          <span className="text-gray-500">•</span>
          <span className="text-gray-700">{pendingMeasurement.points.length} points</span>
          {pendingMeasurement.mode === 'area' && (
            <>
              <span className="text-gray-500">•</span>
              <span className="text-gray-700">{t('search:ui.googleMapMeasurement.perimeter', 'Perimeter:')} {formatMeasureDistance(pendingMeasurement.perimeter)}</span>
            </>
          )}
        </div>
      </div>

      {/* Measurement limit indicator */}
      {isAuthenticated && (
        <div className={`p-3 rounded-xl ${isAtMeasurementLimit ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`}>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">
              {t('search:map.measurementUsage', 'Saved measurements')}
            </span>
            <span className={`text-sm font-bold ${isAtMeasurementLimit ? 'text-red-600' : 'text-gray-700'}`}>
              {measurementCount} / {measurementMaxAllowed}
            </span>
          </div>
          {!measurementIsPro && measurementCount >= measurementMaxAllowed - 1 && (
            <p className="text-xs text-amber-600 mt-1">
              <SoftIcon name="warning" className="inline-block w-4 h-4 mr-1 align-[-3px]" />
              {isAtMeasurementLimit
                ? t('search:ui.googleMapMeasurement.youVeReachedTheFree', 'You\'ve reached the free limit. Upgrade to Pro for more!')
                : t('search:ui.googleMapMeasurement.n1SlotRemainingUpgradeTo', '1 slot remaining. Upgrade to Pro for more measurements.')
              }
            </p>
          )}
        </div>
      )}

      {/* Error message */}
      {measurementSaveError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl">
          <div className="flex items-start gap-2">
            <SoftIcon name="xmark" className="w-6 h-6 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-700">
                {t('search:map.saveFailed', 'Could not save')}
              </p>
              <p className="text-xs text-red-600 mt-0.5">{measurementSaveError}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
