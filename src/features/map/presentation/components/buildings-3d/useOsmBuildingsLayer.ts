import { useCallback, useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import type L from 'leaflet';
import { getBuildingColorsByTime } from '../../../domain/buildingLight';
import { OSM_BUILDINGS_CDN, OSM_BUILDINGS_DATA_SOURCES, type BuildingInfo, type OsmBuildingsLayer } from './osmBuildings';

interface OsmBuildingsLayerOptions {
  map: L.Map;
  enabled: boolean;
  dateTime?: Date;
  onBuildingClick?: (buildingInfo: BuildingInfo) => void;
  highlightedBuilding?: string | number | null;
  popupRef: MutableRefObject<L.Popup | null>;
  showBuildingPopup: (info: BuildingInfo) => void;
}

/**
 * The OSM Buildings layer on the map while `enabled`: the plugin's script
 * loaded once, the data from the first source that works, walls and roofs lit
 * for the hour, shadows for the time, a highlighted building painted blue, and
 * the layer and popup removed when switched off or unmounted.
 */
export function useOsmBuildingsLayer({
  map,
  enabled,
  dateTime,
  onBuildingClick,
  highlightedBuilding,
  popupRef,
  showBuildingPopup,
}: OsmBuildingsLayerOptions) {
  const osmBuildingsRef = useRef<OsmBuildingsLayer | null>(null);
  const scriptLoadedRef = useRef(false);
  const lastHourRef = useRef<number>(-1);
  const dataSourceIndexRef = useRef(0);

  // Get current hour from dateTime
  const getCurrentHour = useCallback(() => {
    return dateTime ? dateTime.getHours() : new Date().getHours();
  }, [dateTime]);

  useEffect(() => {
    if (!enabled) {
      // Remove buildings layer if disabled
      if (osmBuildingsRef.current) {
        try {
          map.removeLayer(osmBuildingsRef.current);
        } catch {
          // Layer might already be removed
        }
        osmBuildingsRef.current = null;
      }
      // Close popup
      if (popupRef.current) {
        map.closePopup(popupRef.current);
        popupRef.current = null;
      }
      return;
    }

    const loadOSMBuildings = () => {
      // Check if OSMBuildings is already loaded
      if (window.OSMBuildings && !osmBuildingsRef.current) {
        initBuildings();
        return;
      }

      // Load the OSM Buildings script if not already loaded
      if (!scriptLoadedRef.current) {
        const script = document.createElement('script');
        script.src = OSM_BUILDINGS_CDN;
        script.async = true;
        script.onload = () => {
          scriptLoadedRef.current = true;
          initBuildings();
        };
        script.onerror = () => {
          // Warning removed
        };
        document.head.appendChild(script);
      }
    };

    const initBuildings = () => {
      if (!window.OSMBuildings || osmBuildingsRef.current) return;

      try {
        // Create OSM Buildings layer
        const osmb = new window.OSMBuildings(map);

        // Load building data from primary source, with fallback
        const dataSource = OSM_BUILDINGS_DATA_SOURCES[dataSourceIndexRef.current];
        osmb.load(dataSource);

        // Set initial style based on time
        const hour = getCurrentHour();
        const colors = getBuildingColorsByTime(hour);
        osmb.style(colors);
        lastHourRef.current = hour;

        // Set initial date/time for shadow projection
        if (dateTime) {
          osmb.date(dateTime);
        } else {
          osmb.date(new Date());
        }

        // Handle building click events
        osmb.click((info: BuildingInfo) => {
          // Show popup with building info
          showBuildingPopup(info);

          // Call custom handler if provided
          if (onBuildingClick) {
            onBuildingClick(info);
          }
        });

        // Custom feature styling - highlight specific buildings
        if (highlightedBuilding) {
          osmb.each((feature) => {
            if (feature.id === highlightedBuilding) {
              feature.wallColor = 'rgba(2, 82, 205, 0.95)'; // Primary blue
              feature.roofColor = 'rgba(59, 130, 246, 0.9)';
            }
            return true; // Include feature
          });
        }

        osmBuildingsRef.current = osmb;
      } catch {
        // Warning removed
        // Try fallback data source
        if (dataSourceIndexRef.current < OSM_BUILDINGS_DATA_SOURCES.length - 1) {
          dataSourceIndexRef.current++;
          initBuildings();
        }
      }
    };

    loadOSMBuildings();

    return () => {
      if (osmBuildingsRef.current) {
        try {
          map.removeLayer(osmBuildingsRef.current);
        } catch {
          // Cleanup error - ignore
        }
        osmBuildingsRef.current = null;
      }
      if (popupRef.current) {
        map.closePopup(popupRef.current);
        popupRef.current = null;
      }
    };
  }, [enabled, map, onBuildingClick, highlightedBuilding, getCurrentHour, showBuildingPopup, dateTime, popupRef]);

  // Update date/time for shadow projection AND building colors
  useEffect(() => {
    if (osmBuildingsRef.current && enabled) {
      try {
        const hour = getCurrentHour();

        // Update shadow projection
        if (dateTime) {
          osmBuildingsRef.current.date(dateTime);
        }

        // Update building colors if hour changed (with smooth transition feel)
        if (hour !== lastHourRef.current) {
          const colors = getBuildingColorsByTime(hour);
          osmBuildingsRef.current.style(colors);
          lastHourRef.current = hour;
        }
      } catch {
        // Update error - ignore
      }
    }
  }, [dateTime, enabled, getCurrentHour]);
}
