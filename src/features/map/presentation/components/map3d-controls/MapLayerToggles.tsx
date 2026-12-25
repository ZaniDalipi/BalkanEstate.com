import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Map3DControlsProps } from './map3DControlsProps';

/** 2D/3D, the floor panel, shadows, floor labels and nearby places. */
export const MapLayerToggles: React.FC<Pick<Map3DControlsProps, 'is3DMode' | 'showShadows' | 'showFloorLabels' | 'showFloorIndicator' | 'hasFloorInfo' | 'showPOI' | 'toggle3DMode' | 'setShowShadows' | 'setShowFloorLabels' | 'setShowFloorIndicator' | 'setShowPOI'>> = ({ is3DMode, showShadows, showFloorLabels, showFloorIndicator, hasFloorInfo, showPOI, toggle3DMode, setShowShadows, setShowFloorLabels, setShowFloorIndicator, setShowPOI }) => {
  const { t } = useTranslation(['property']);
  return (
    <>
      <button
        onClick={toggle3DMode}
        className={`w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-2 rounded-lg font-bold text-[10px] sm:text-sm shadow-lg transition-all flex items-center justify-center ${
              is3DMode
                ? 'bg-slate-900/90 text-white border border-slate-600'
                : 'bg-white/90 text-slate-800'
            }`}
      >
        {is3DMode ? '2D' : '3D'}
      </button>

      {/* Floors overlay toggle - shows the property floor indicator */}
      {hasFloorInfo && (
        <button
          onClick={() => setShowFloorIndicator(!showFloorIndicator)}
          className={`w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-2 rounded-lg font-bold text-[10px] sm:text-sm shadow-lg transition-all flex items-center justify-center gap-1 ${
                showFloorIndicator
                  ? 'bg-emerald-600 text-white border border-emerald-500'
                  : 'bg-slate-900/90 text-white border border-slate-600'
              }`}
          title={t('property:floorIndicator.title', 'Floors')}
        >
          <SoftIcon name="building" className="w-5 h-5" />
          <span className="hidden sm:inline text-xs">
            {t('property:floorIndicator.title', 'Floors')}
          </span>
        </button>
      )}

      <button
        onClick={() => setShowShadows(!showShadows)}
        className={`w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-2 rounded-lg font-bold text-[10px] sm:text-sm shadow-lg transition-all flex items-center justify-center gap-1 ${
              showShadows
                ? 'bg-amber-500 text-white border border-amber-400'
                : 'bg-slate-900/90 text-white border border-slate-600'
            }`}
        title={t('property:map3d.shadows', 'Show Building Shadows')}
      >
        <SoftIcon name="sun" className="w-5 h-5" />
        <span className="hidden sm:inline text-xs">
          {showShadows ? t('property:map3d.shadowsOn', 'Shadows') : t('property:map3d.shadowsOff', 'Shadows')}
        </span>
      </button>
      <button
        onClick={() => setShowFloorLabels(!showFloorLabels)}
        className={`w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-2 rounded-lg font-bold text-[10px] sm:text-sm shadow-lg transition-all flex items-center justify-center gap-1 ${
              showFloorLabels
                ? 'bg-blue-600 text-white border border-blue-500'
                : 'bg-slate-900/90 text-white border border-slate-600'
            }`}
        title={t('property:map3d.floorLabels', 'Show Floor Levels')}
      >
        <SoftIcon name="building" className="w-5 h-5" />
        <span className="hidden sm:inline text-xs">
          {showFloorLabels ? t('property:map3d.hideFloors', 'Hide') : t('property:map3d.showFloors', 'Labels')}
        </span>
      </button>
      {setShowPOI && (
        <button
          onClick={() => setShowPOI(!showPOI)}
          className={`w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-2 rounded-lg font-bold text-[10px] sm:text-sm shadow-lg transition-all flex items-center justify-center gap-1 ${
                showPOI
                  ? 'bg-green-600 text-white border border-green-500'
                  : 'bg-slate-900/90 text-white border border-slate-600'
              }`}
          title={t('property:map3d.nearbyPlaces', 'Nearby Places')}
        >
          <SoftIcon name="pin" className="w-5 h-5" />
          <span className="hidden sm:inline text-xs">
            {t('property:map3d.nearbyPOI', 'Nearby')}
          </span>
        </button>
      )}
    </>
  );
};
