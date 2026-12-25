// Map3DControls Component
// Extracted from Map3DBuildings.tsx
// Contains all control UI: 3D toggle, shadows, floor labels, timelapse panel,
// floor level indicator, and bottom action buttons

import React from 'react';
import type { Map3DControlsProps } from './map3d-controls/map3DControlsProps';
import { FloorLevelPanel } from './map3d-controls/FloorLevelPanel';
import { FloorsButton } from './map3d-controls/FloorsButton';
import { Tour360Button } from './map3d-controls/Tour360Button';
import { MapLayerToggles } from './map3d-controls/MapLayerToggles';
import { SunShadowsToggle } from './map3d-controls/SunShadowsToggle';
import { DockedSunBar } from './map3d-controls/DockedSunBar';
import { MapBottomActions } from './map3d-controls/MapBottomActions';

export type { Map3DControlsProps };

const Map3DControls: React.FC<Map3DControlsProps> = (props) => {
  const { hasFloorInfo, showFloorIndicator, show360Tour, has360Tour, enableShadowTimelapse, showTimelapse } = props;

  return (
    <>
      {/* Floor Level Panel - left side of map */}
      {hasFloorInfo && showFloorIndicator && !show360Tour && (
        <FloorLevelPanel {...props} />
      )}

      {/* Collapsed floor indicator - "Floors" button */}
      {hasFloorInfo && !showFloorIndicator && !show360Tour && (
        <FloorsButton {...props} />
      )}

      {/* 360 Tour button for non-apartment types (villas, houses, land) */}
      {!hasFloorInfo && has360Tour && !show360Tour && (
        <Tour360Button {...props} />
      )}

      {/* 2D/3D Toggle, Floor Labels Toggle, Shadow Toggle, Nearby, Floors overlay, and Timelapse - top right */}
      {!show360Tour && (
        <div className="absolute top-[3.5rem] sm:top-[5.25rem] right-1.5 sm:right-4 z-10 flex flex-col items-end gap-1 sm:gap-2 max-h-[calc(100%-120px)] max-w-[calc(100%-1rem)] sm:max-w-none overflow-y-auto">
          <MapLayerToggles {...props} />

          {/* Shadow Timelapse - inline below control buttons to avoid overlap */}
          {enableShadowTimelapse && (
            <SunShadowsToggle {...props} />
          )}
        </div>
      )}

      {/* Phones & tablets: Sun & Shadows docked along the bottom of the map */}
      {enableShadowTimelapse && showTimelapse && !show360Tour && (
        <DockedSunBar {...props} />
      )}

      {/* Bottom controls */}
      {!show360Tour && (
        <MapBottomActions {...props} />
      )}
    </>
  );
};

export default Map3DControls;
