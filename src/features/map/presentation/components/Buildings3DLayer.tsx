// Buildings3DLayer Component
// Adds 3D building extrusions with realistic time-based shadows and dynamic theming
// Enhanced with OSM Buildings for detailed 3D visualization

import { useMap } from 'react-leaflet';
import type { BuildingInfo } from './buildings-3d/osmBuildings';
import './buildings-3d/canvasReadbackPatch';
import { useBuildingPopup } from './buildings-3d/useBuildingPopup';
import { useOsmBuildingsLayer } from './buildings-3d/useOsmBuildingsLayer';

interface Buildings3DLayerProps {
  enabled: boolean;
  dateTime?: Date; // For shadow projection and theme based on sun position
  onBuildingClick?: (buildingInfo: BuildingInfo) => void;
  highlightedBuilding?: string | number | null;
  showBuildingInfo?: boolean; // Show popup on building click
}

/**
 * Buildings3DLayer Component
 *
 * Adds 3D building extrusions using OSM Buildings.
 * Enhanced features for real estate:
 * - 3D building extrusions with realistic shadows
 * - Dynamic theming based on time of day (dawn, noon, sunset, night)
 * - Time-based shadow projection (see sunlight at any hour)
 * - Building click interaction with info popup
 * - Smooth integration with Leaflet
 * - Fallback data sources for reliability
 */
const Buildings3DLayer: React.FC<Buildings3DLayerProps> = ({
  enabled,
  dateTime,
  onBuildingClick,
  highlightedBuilding,
  showBuildingInfo = true,
}) => {
  const map = useMap();
  const { popupRef, showBuildingPopup } = useBuildingPopup(map, showBuildingInfo);
  useOsmBuildingsLayer({ map, enabled, dateTime, onBuildingClick, highlightedBuilding, popupRef, showBuildingPopup });

  return null;
};

export default Buildings3DLayer;

// Export helpers for use in other components
export { getTimePeriod, getBuildingColorsByTime } from '../../domain/buildingLight';
export type { TimePeriod } from '../../domain/buildingLight';
export { OSM_BUILDINGS_DATA_SOURCES } from './buildings-3d/osmBuildings';
export type { BuildingInfo };
export type { Buildings3DLayerProps };
