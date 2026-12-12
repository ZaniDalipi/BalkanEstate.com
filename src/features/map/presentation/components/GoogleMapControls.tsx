/**
 * GoogleMapControls - picks the desktop or phone map controls and shows the
 * legends. The controls themselves live in `desktop-controls/`,
 * `layer-dock/` and `mobile-controls/`.
 */

import React from 'react';
import L from 'leaflet';
import { type MapStyleType, type ClimateRiskType } from './googleMapConstants';
import { Legend, ClimateRiskLegend } from './GoogleMapLegend';
import DesktopMapControls from './desktop-controls/DesktopMapControls';
import MobileMapControls from './mobile-controls/MobileMapControls';
import type { GoogleMapControlsProps } from './googleMapControlsProps';

export type { GoogleMapControlsProps };

const GoogleMapControls: React.FC<GoogleMapControlsProps> = (props) => {
  const { isMobile, hideControls, selectedClimateRisk, isLegendOpen, drawnBounds, onDrawComplete } = props;

  return (
    <>
      {/* Desktop Climate Risk Legend (phones show their own in MobileMapControls).
          Moves below the search dock when there is one (`--map-dock-h`). */}
      {!isMobile && selectedClimateRisk !== 'none' && (
        <div className="absolute top-[calc(var(--map-dock-h,0px)+3.5rem)] left-4 z-[1000] transition-[top] duration-300 motion-reduce:transition-none">
          <ClimateRiskLegend riskType={selectedClimateRisk} />
        </div>
      )}

      {!isMobile && !hideControls && (
        <DesktopMapControls
          {...props}
          hasDrawnArea={drawnBounds !== null}
          clearDrawnArea={() => onDrawComplete(null)}
        />
      )}

      {isLegendOpen && !isMobile && (
        <div className="absolute bottom-20 left-4 z-[1000] animate-fade-in">
          <Legend />
        </div>
      )}

      {isMobile && !hideControls && <MobileMapControls {...props} />}
    </>
  );
};

export default GoogleMapControls;
