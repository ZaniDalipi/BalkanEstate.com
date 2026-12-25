import React from 'react';
import { useTranslation } from 'react-i18next';
import type { MapFilterControlsProps } from './mapFilterControlsProps';

type Props = Pick<MapFilterControlsProps, 'mapType' | 'setMapType' | 'drawnBounds' | 'onDrawComplete'>;

/** Clean, Color, Street and Satellite; Clean also clears a drawn area. */
export const MapStyleSwitch: React.FC<Props> = ({ mapType, setMapType, drawnBounds, onDrawComplete }) => {
  const { t } = useTranslation(['search']);
  return (
    <div className="flex items-center bg-neutral-200/50 p-0.5 rounded-full" role="radiogroup" aria-label={t('search:ui.mapFilterControls.mapStyle', 'Map style')}>
      <button
        onClick={() => { setMapType('positron'); if (drawnBounds) onDrawComplete(null); }}
        className={`px-2.5 py-1.5 xl:px-3 rounded-full whitespace-nowrap text-xs xl:text-[13px] landscape:px-2 landscape:py-1 font-semibold transition-all ${
          mapType === 'positron'
            ? 'bg-white shadow text-primary'
            : 'text-neutral-600 hover:bg-white/50'
        }`}
        aria-label={t('search:ui.mapFilterControls.cleanMapStyleMinimalProperties', 'Clean map style - minimal, properties stand out')}
        aria-pressed={mapType === 'positron'}
      >
        {t('search:map.clean', 'Clean')}
      </button>
      <button
        onClick={() => setMapType('voyager')}
        className={`px-2.5 py-1.5 xl:px-3 rounded-full whitespace-nowrap text-xs xl:text-[13px] landscape:px-2 landscape:py-1 font-semibold transition-all ${
          mapType === 'voyager'
            ? 'bg-white shadow text-primary'
            : 'text-neutral-600 hover:bg-white/50'
        }`}
        aria-label={t('search:ui.mapFilterControls.colorMapStyleShowsNeighborhoods', 'Color map style - shows neighborhoods, parks, amenities')}
        aria-pressed={mapType === 'voyager'}
      >
        {t('search:map.color', 'Color')}
      </button>
      <button
        onClick={() => setMapType('street')}
        className={`px-2.5 py-1.5 xl:px-3 rounded-full whitespace-nowrap text-xs xl:text-[13px] landscape:px-2 landscape:py-1 font-semibold transition-all ${
          mapType === 'street'
            ? 'bg-white shadow text-primary'
            : 'text-neutral-600 hover:bg-white/50'
        }`}
        aria-label={t('search:ui.mapFilterControls.streetMapStyle', 'Street map style')}
        aria-pressed={mapType === 'street'}
      >
        {t('search:map.street')}
      </button>
      <button
        onClick={() => setMapType('satellite')}
        className={`px-2.5 py-1.5 xl:px-3 rounded-full whitespace-nowrap text-xs xl:text-[13px] landscape:px-2 landscape:py-1 font-semibold transition-all ${
          mapType === 'satellite'
            ? 'bg-white shadow text-primary'
            : 'text-neutral-600 hover:bg-white/50'
        }`}
        aria-label={t('search:ui.mapFilterControls.satelliteAerialImagery', 'Satellite aerial imagery')}
        aria-pressed={mapType === 'satellite'}
      >
        {t('search:map.satellite')}
      </button>
    </div>
  );
};
