import { useCallback, useRef } from 'react';
import L from 'leaflet';
import type { BuildingInfo } from './osmBuildings';
import { buildingPopupHtml } from './buildingPopupHtml';

/** The building info popup: one at a time, opened on a click when `showBuildingInfo` is on. */
export function useBuildingPopup(map: L.Map, showBuildingInfo: boolean) {
  const popupRef = useRef<L.Popup | null>(null);

  // Show building info popup
  const showBuildingPopup = useCallback((info: BuildingInfo) => {
    if (!showBuildingInfo || !map) return;

    // Close existing popup
    if (popupRef.current) {
      map.closePopup(popupRef.current);
    }

    const popupContent = buildingPopupHtml(info);

    popupRef.current = L.popup({
      closeButton: true,
      className: 'building-info-popup',
      maxWidth: 250,
    })
      .setLatLng([info.lat, info.lon])
      .setContent(popupContent)
      .openOn(map);
  }, [map, showBuildingInfo]);

  return { popupRef, showBuildingPopup };
}
