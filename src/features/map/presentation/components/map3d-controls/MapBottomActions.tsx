import React from 'react';
import { useTranslation } from 'react-i18next';
import { MAP_DESTINATIONS } from '@/shared/map/mapDestination';
import type { Map3DControlsProps } from './map3DControlsProps';

/** Fly to the property, and open the full map for its market. */
export const MapBottomActions: React.FC<Pick<Map3DControlsProps, 'showTimelapse' | 'flyToProperty' | 'onNavigateToMap' | 'mapDestination'>> = ({ showTimelapse, flyToProperty, onNavigateToMap, mapDestination }) => {
  const { t } = useTranslation(['property']);
  // A missing destination is a caller that has no market to name, not an
  // error: the neutral entry keeps the button reading "Full Map".
  const destination = mapDestination ?? MAP_DESTINATIONS.unknown;
  const destinationLabel = t(destination.labelKey, destination.labelFallback);

  return (
    <div className={`absolute bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 z-10 items-center gap-1.5 sm:gap-2 ${showTimelapse ? 'hidden lg:flex' : 'flex'}`}>
      <button
        onClick={flyToProperty}
        className="flex items-center gap-1 sm:gap-2 px-2.5 sm:px-5 py-1.5 sm:py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs sm:text-sm rounded-lg shadow-lg transition-all"
      >
        <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71L12 2z" />
        </svg>
        <span className="hidden sm:inline">{t('property:cinematicMap.controls.play', 'Fly to Property')}</span>
        <span className="sm:hidden">{t('property:cinematicMap.controls.flyShort', 'Fly')}</span>
      </button>
      {onNavigateToMap && (
        <button
          onClick={onNavigateToMap}
          aria-label={destinationLabel}
          title={destinationLabel}
          className={`flex items-center gap-1 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-slate-900/90 hover:bg-slate-800 font-medium text-xs sm:text-sm rounded-lg shadow-lg transition-all border ${destination.accentClassName}`}
        >
          <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
          <span className="hidden sm:inline">{destinationLabel}</span>
          <span className="sm:hidden">
            {t(destination.shortLabelKey, destination.shortLabelFallback)}
          </span>
        </button>
      )}
    </div>
  );
};
