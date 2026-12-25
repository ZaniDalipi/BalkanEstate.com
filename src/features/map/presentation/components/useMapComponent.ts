import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import './map-state/map3dPerspectiveStyles';
import type { MapComponentProps } from './map-state/mapComponentProps';
import { useGoogleMapsFallback } from './map-state/useGoogleMapsFallback';
import { useMapLayers } from './map-state/useMapLayers';
import { useMapCentre } from './map-state/useMapCentre';
import { useSunShadow } from './map-state/useSunShadow';

export { TILE_LAYERS, USE_GOOGLE_MAPS } from './map-state/mapComponentProps';
export type { MapComponentProps, TileLayerType } from './map-state/mapComponentProps';

/**
 * The map's state: Google or Leaflet (map-state/useGoogleMapsFallback), tiles
 * and layers (useMapLayers), map moves (useMapCentre), the sun controls
 * (useSunShadow), and here the listings with coordinates, the start view and
 * the popup's View details.
 */
export function useMapComponent(props: MapComponentProps) {
  const {
    properties,
    onMapMove,
    userLocation,
    isMobile,
  } = props;

  const { t } = useTranslation(['search']);
  const fallback = useGoogleMapsFallback();
  const layers = useMapLayers(isMobile);
  const centre = useMapCentre(onMapMove);
  const sun = useSunShadow(layers.show3DBuildings);

  const validProperties = useMemo(() => {
    const valid = properties.filter(
      (p) => p.lat != null && !isNaN(p.lat) && p.lng != null && !isNaN(p.lng)
    );

    return valid;
  }, [properties]);

  // Show all valid properties on the map — no artificial marker limit.
  // Properties are already filtered by filterProperties() before reaching the map,
  // so the count is manageable. Promoted listings get priority styling via the marker component.
  const propertiesInView = validProperties;

  const { center, zoom } = useMemo(() => {
    if (userLocation) return { center: userLocation, zoom: 13 };
    return { center: [41.5, 22] as [number, number], zoom: 7 };
  }, [userLocation]);

  // Leaflet-map popup CTA. Same reasoning as the Google map's handleViewDetails:
  // resolve the property from the markers we are already rendering and hand the
  // object to the detail page with the navigation, so it renders at once.
  const handlePopupClick = (propertyId: string) => {
    const property = propertiesInView.find((p) => p.id === propertyId);
    if (property) {
      navigate(paths.property(propertyId), { state: { property } });
      return;
    }

    // Marker gone from view between render and click — fall back to the
    // URL-driven route, which re-fetches the listing by id.
    navigate(paths.property(propertyId));
  };

  return {
    t,

    // Location
    userLocation,

    // Google Maps fallback
    ...fallback,

    // Map state, map options
    ...layers,
    ...centre,
    ...sun,

    // Computed
    propertiesInView,
    center,
    zoom,

    // Handlers
    handlePopupClick,
  };
}

export type UseMapComponentReturn = ReturnType<typeof useMapComponent>;
