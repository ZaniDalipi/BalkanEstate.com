import React from 'react';
import { useTranslation } from 'react-i18next';
import type { MeasurementDTO as SavedMeasurement } from '../../../data/measurement/measurementApi';
import { usagePercent } from '../../../domain/measurementView';

interface Props { measurements: SavedMeasurement[]; maxAllowed: number; isPro: boolean }

/** The title, how many of the plan's measurements are used, and a bar (amber at the limit). */
export const MeasurementsHeader: React.FC<Props> = ({ measurements, maxAllowed, isPro }) => {
  const { t } = useTranslation(['common', 'account']);
  return (
    <>
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-xl font-semibold text-gray-800">{t('common:measurements.title')}</h2>
        <p className="text-sm text-gray-500 mt-1">
          {t('common:measurements.usageCount', { count: measurements.length, max: maxAllowed })}
        </p>
      </div>
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
        isPro ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
      }`}>
        {isPro ? t('common:measurements.planPro') : t('common:measurements.planFree')}: {t('common:measurements.maxAllowed', { count: maxAllowed })}
      </span>
    </div>

    {/* Progress bar */}
    <div className="w-full bg-gray-200 rounded-full h-1.5">
      <div
        className={`h-1.5 rounded-full transition-all ${
          measurements.length >= maxAllowed ? 'bg-amber-500' : 'bg-blue-600'
        }`}
        style={{ width: `${usagePercent(measurements.length, maxAllowed)}%` }}
      />
    </div>
    </>
  );
};
