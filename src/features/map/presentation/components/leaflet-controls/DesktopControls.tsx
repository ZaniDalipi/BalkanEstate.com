import React from 'react';
import { useTranslation } from 'react-i18next';
import { PencilIcon, XCircleIcon, CrosshairsIcon } from '@/src/shared/icons';
import SunPositionControl from '../SunPositionControl';
import { Legend } from '@/src/features/map/presentation/components/markers/MapPropertyMarker';
import { MapStyleSwitch } from './MapStyleSwitch';
import { DesktopLayerToggles } from './DesktopLayerToggles';
import { DesktopDrawnAreaActions } from './DesktopDrawnAreaActions';
import type { MapFilterControlsProps } from './mapFilterControlsProps';

type Props = Pick<
  MapFilterControlsProps,
  | 'mapType'
  | 'setMapType'
  | 'isLegendOpen'
  | 'setIsLegendOpen'
  | 'showCadastre'
  | 'setShowCadastre'
  | 'showLandmarks'
  | 'setShowLandmarks'
  | 'show3DBuildings'
  | 'setShow3DBuildings'
  | 'showMeasurement'
  | 'setShowMeasurement'
  | 'isMapOptionsOpen'
  | 'setIsMapOptionsOpen'
  | 'selectedMapOption'
  | 'selectedClimateRisk'
  | 'handleMapOptionChange'
  | 'handleClimateRiskChange'
  | 'isDrawing'
  | 'onDrawStart'
  | 'drawnBounds'
  | 'onDrawComplete'
  | 'isAuthenticated'
  | 'onSaveSearch'
  | 'isSaving'
  | 'onRecenter'
  | 'handleShadowTimeChange'
  | 'handleSeasonChange'
>;

/** The desktop bar (recenter, style, draw), layer toggles, area actions, legend and sun control. */
export const DesktopControls: React.FC<Props> = (props) => {
  const { isLegendOpen, show3DBuildings, showMeasurement, isDrawing, onDrawStart, drawnBounds, onRecenter, handleShadowTimeChange, handleSeasonChange } = props;
  const { t } = useTranslation(['search']);
  return (
    <>
      <div className="absolute bottom-24 landscape:bottom-6 right-4 landscape:right-2 z-[1000] flex-col items-end gap-2 landscape:gap-1.5 hidden md:flex">
        {/* Main control bar - compact with glass effect */}
        <div className="bg-white/80 backdrop-blur-md border border-white/50 p-1.5 landscape:p-1 rounded-full shadow-md shadow-black/10 flex items-center gap-1.5 transition-all duration-300">
          <button
            onClick={onRecenter}
            className="p-1.5 landscape:p-1 rounded-full transition-colors hover:bg-black/10"
            aria-label={t('search:map.centerOnLocation')}
          >
            <CrosshairsIcon className="w-5 h-5 text-neutral-700" />
          </button>
          <MapStyleSwitch {...props} />
          <button
            onClick={onDrawStart}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs xl:text-[13px] landscape:px-2 landscape:py-1 font-semibold rounded-full shadow-md transition-colors ${
              isDrawing
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-neutral-800 text-white hover:bg-neutral-900'
            }`}
            aria-label={isDrawing ? t('search:map.cancel') : t('search:map.drawArea')}
            aria-pressed={isDrawing}
          >
            {isDrawing ? <XCircleIcon className="w-4 h-4" /> : <PencilIcon className="w-4 h-4" />}
            <span className="landscape:hidden">{isDrawing ? t('search:map.cancel') : t('search:map.drawArea')}</span>
          </button>
        </div>

        {/* Layer toggles - compact row with glass effect */}
        <DesktopLayerToggles {...props} />

        {drawnBounds && !isDrawing && (
          <DesktopDrawnAreaActions {...props} />
        )}
      </div>
      {/* Legend - positioned above the newsletter on desktop, hidden when measurement tool is open */}
      {isLegendOpen && !showMeasurement && (
        <div className="absolute bottom-12 left-4 z-[1000] animate-fade-in">
          <Legend isNightMode={false} />
        </div>
      )}

      {/* Sun Position Control - for shadow simulation when 3D buildings are enabled */}
      {show3DBuildings && (
        <div className="absolute top-[calc(var(--map-dock-h,0px)+1rem)] left-4 z-[1000] transition-[top] duration-300 motion-reduce:transition-none">
          <SunPositionControl
            onDateTimeChange={handleShadowTimeChange}
            onSeasonChange={handleSeasonChange}
            isNightMode={false}
            enabled={show3DBuildings}
          />
        </div>
      )}
    </>
  );
};
