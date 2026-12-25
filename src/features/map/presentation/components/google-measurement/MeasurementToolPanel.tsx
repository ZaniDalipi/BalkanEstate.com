import React from 'react';
import { useTranslation } from 'react-i18next';
import { XCircleIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { GoogleMapMeasurementProps } from './googleMeasurementProps';
import { MeasureModeToggle } from './MeasureModeToggle';
import { MeasureResults } from './MeasureResults';
import { MeasureActions } from './MeasureActions';

/** The floating measuring panel: mode, hint, running result and actions. */
export const MeasurementToolPanel: React.FC<GoogleMapMeasurementProps> = (p) => {
  const { t } = useTranslation(['search', 'common']);
  const { setShowMeasurement, measurementMode, setMeasurementMode, measurementPoints, setMeasurementPoints, measurementArea, measurementPerimeter, measurementDistance } = p;

  return (
    <div
      className="absolute left-4 z-[1002] p-4 rounded-2xl shadow-lg border border-white/30 max-w-xs overflow-y-auto"
      style={{
        // Sit below the floating search bar (which is offset by the safe-area inset on iOS),
        // same as the Locate/Draw controls, so the header and close button stay visible.
        top: 'calc(var(--floating-search-top-pad, 8px) + 60px)',
        maxHeight: 'calc(100% - var(--floating-search-top-pad, 8px) - 140px)',
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(20px)',
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-sm text-gray-800 flex items-center gap-2">
          <SoftIcon name="ruler" className="w-5 h-5" />
          {t('search:map.measure', 'Measure Land')}
        </h3>
        <button
          onClick={() => setShowMeasurement(false)}
          className="p-1 rounded-full hover:bg-gray-100 text-gray-500"
          aria-label={t('common:close', 'Close')}
        >
          <XCircleIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Mode toggle */}
      <MeasureModeToggle measurementMode={measurementMode} setMeasurementMode={setMeasurementMode} setMeasurementPoints={setMeasurementPoints} />

      {/* Instructions */}
      <p className="text-xs text-gray-500 mb-3">
        {measurementMode === 'area'
          ? t('search:ui.googleMapMeasurement.clickOnTheMapTo', 'Click on the map to draw a polygon. Add at least 3 points.')
          : t('search:ui.googleMapMeasurement.clickOnTheMapTo2', 'Click on the map to add points and measure distance.')}
      </p>

      {/* Current measurement results */}
      <MeasureResults measurementMode={measurementMode} measurementPoints={measurementPoints} measurementArea={measurementArea} measurementPerimeter={measurementPerimeter} measurementDistance={measurementDistance} />

      {/* Actions */}
      <MeasureActions {...p} />
    </div>
  );
};
