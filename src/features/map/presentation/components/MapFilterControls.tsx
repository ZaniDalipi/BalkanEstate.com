import React from 'react';
import type { MapFilterControlsProps } from './leaflet-controls/mapFilterControlsProps';
import { MapReadouts } from './leaflet-controls/MapReadouts';
import { DesktopControls } from './leaflet-controls/DesktopControls';
import { MobileLayerMenu } from './leaflet-controls/MobileLayerMenu';
import { MobileTopBar } from './leaflet-controls/MobileTopBar';

/**
 * The leaflet map's control layer: the readouts, then the desktop controls
 * or, on phones, the layers button and the top-right bar.
 */
const MapFilterControls: React.FC<MapFilterControlsProps> = (props) => {
  const { isMobile, hideControls } = props;

  return (
    <>
      <MapReadouts {...props} />

      {/* Desktop Controls - positioned above the newsletter bar */}
      {!isMobile && !hideControls && <DesktopControls {...props} />}

      {/* Mobile Controls - hidden on desktop via CSS as fallback */}
      {isMobile && !hideControls && (
        <>
          {/* Mobile: Layers FAB with liquid glass dropdown */}
          <MobileLayerMenu {...props} />

          {/* Mobile: Top right compact controls */}
          <MobileTopBar {...props} />

        </>
      )}
    </>
  );
};

export default MapFilterControls;
