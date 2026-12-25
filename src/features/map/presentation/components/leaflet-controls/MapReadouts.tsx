import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import SunArcAnimation from '../SunArcAnimation';
import { ClimateRiskLegend } from '../ClimateRiskLayer';
import { TILE_LAYERS } from '../useMapComponent';
import type { MapFilterControlsProps } from './mapFilterControlsProps';

type Props = Pick<
  MapFilterControlsProps,
  | 'mapType'
  | 'show3DBuildings'
  | 'isMapOptionsOpen'
  | 'selectedClimateRisk'
  | 'currentZoom'
  | 'mapCenterLat'
  | 'mapCenterLng'
  | 'shadowDateTime'
  | 'selectedSeason'
  | 'isManualTimeControl'
>;

/** The sun arc (3D), the zoom and centre readout, and the climate legend. */
export const MapReadouts: React.FC<Props> = ({ mapType, show3DBuildings, isMapOptionsOpen, selectedClimateRisk, currentZoom, mapCenterLat, mapCenterLng, shadowDateTime, selectedSeason, isManualTimeControl }) => {
  return (
    <>
      {/* Sun/Moon arc animation - shows celestial body position when 3D buildings enabled */}
      {show3DBuildings && (
        <SunArcAnimation
          hour={shadowDateTime.getHours() + shadowDateTime.getMinutes() / 60}
          enabled={show3DBuildings}
          isNightMode={false}
          longitude={mapCenterLng}
          latitude={mapCenterLat}
          useRealTime={!isManualTimeControl}
          season={selectedSeason}
        />
      )}

      {/* Debug Info Display - shows zoom level and coordinates. On the left it
          moves below the search dock when a search page shows one (`--map-dock-h`). */}
      <div className={`absolute ${show3DBuildings ? 'top-4 right-4' : 'top-[calc(var(--map-dock-h,0px)+1rem)] left-4 transition-[top] duration-300 motion-reduce:transition-none'} z-[1001] bg-black/80 text-white text-[10px] font-mono px-2 py-1 rounded-md backdrop-blur-sm shadow-md`}>
        <span className="inline-flex items-center gap-0.5"><SoftIcon name="search" className="w-3.5 h-3.5" />{currentZoom}/{TILE_LAYERS[mapType]?.maxZoom || 21} <SoftIcon name="pin" className="w-3.5 h-3.5 ml-1" />{mapCenterLat.toFixed(3)},{mapCenterLng.toFixed(3)}</span>
      </div>

      {/* Climate Risk Legend - TOP LEFT, under zoom display (both mobile and desktop) */}
      {selectedClimateRisk !== 'none' && !isMapOptionsOpen && (
        <div className={`absolute ${show3DBuildings ? 'top-14 right-4' : 'top-[calc(var(--map-dock-h,0px)+3.5rem)] left-4 transition-[top] duration-300 motion-reduce:transition-none'} z-[1000]`}>
          <ClimateRiskLegend riskType={selectedClimateRisk} />
        </div>
      )}
    </>
  );
};
