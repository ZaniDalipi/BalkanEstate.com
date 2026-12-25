import React, { useState, useMemo } from 'react';
import { Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import type { Property } from '@/src/shared/types/models';
import { useProgressiveList } from '@/src/shared/hooks/useProgressiveList';
import { getMarkerIcon } from './markerIcons';
import { wrapIconWithEntrance } from './entranceIcon';
import { hasValidCoordinates, computeColocatedOffsets } from '../../../../domain/markerPlacement';
import { useEntranceIcons } from './useEntranceIcons';
import { PropertyPopup } from './PropertyPopup';

/**
 * Markers Component
 *
 * Renders all property markers on the map with zoom-responsive icons.
 * Supports night mode with glowing neon-style markers.
 */
interface MarkersProps {
  properties: Property[];
  onPopupClick: (id: string) => void;
  hoveredPropertyId?: string | null;
  isNightMode?: boolean;
}

/**
 * How many markers go up with the page, and how many follow per idle callback.
 * Sized so the first batch covers a phone screen at a normal zoom: what the
 * visitor can actually see is there in the first frame, the rest of the country
 * fills in behind it.
 */
const MARKERS_IN_FIRST_PAINT = 24;
const MARKERS_PER_CHUNK = 40;

const MarkersComponent: React.FC<MarkersProps> = ({ properties, onPopupClick, hoveredPropertyId, isNightMode = false }) => {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  const { animateEntrance, entranceIconsRef } = useEntranceIcons();

  useMapEvents({
    zoomend: () => {
      setZoom(map.getZoom());
    },
  });

  // Helper to check if property is actively promoted
  const isPropertyPromoted = (prop: Property) =>
    prop.isPromoted && prop.promotionEndDate && prop.promotionEndDate > Date.now();

  // Compute offsets for co-located properties. Over the whole result set, not
  // just the markers on screen yet: a listing's offset must not shift when the
  // one it shares a doorstep with arrives in a later chunk.
  const colocatedOffsets = useMemo(() => computeColocatedOffsets(properties), [properties]);

  // Mounting a few hundred markers is a commit whose cost the visitor pays as a
  // frozen screen — and on the search page that commit is the one a back press
  // lands in. The first batch goes up with the page; the rest arrive at idle.
  const visibleProperties = useProgressiveList(properties, {
    initial: MARKERS_IN_FIRST_PAINT,
    chunk: MARKERS_PER_CHUNK,
  });

  return (
    <>
      {visibleProperties.map((prop, idx) => {
        // Skip properties without valid, in-range coordinates
        if (!hasValidCoordinates(prop)) {
          return null;
        }
        const isPromoted = isPropertyPromoted(prop);
        // Shared per appearance: a render that changes nothing about this marker
        // hands back the very same object, and react-leaflet leaves its DOM
        // alone instead of rebuilding it.
        const baseIcon = getMarkerIcon(prop, zoom, prop.id === hoveredPropertyId, isNightMode);
        let icon = baseIcon;
        if (animateEntrance) {
          const wrapped = entranceIconsRef.current.get(prop.id)
            ?? wrapIconWithEntrance(baseIcon, idx, properties.length);
          entranceIconsRef.current.set(prop.id, wrapped);
          icon = wrapped;
        }
        const offset = colocatedOffsets.get(prop.id);
        const markerLat = offset ? prop.lat + offset[0] : prop.lat;
        const markerLng = offset ? prop.lng + offset[1] : prop.lng;
        return (
          <Marker
            key={prop.id}
            position={[markerLat, markerLng]}
            icon={icon}
            zIndexOffset={isPromoted ? 1000 : 0} // Promoted markers appear on top
          >
            <Popup
              maxWidth={isPromoted ? 200 : 170}
              minWidth={isPromoted ? 150 : 130}
              className={`property-popup ${isPromoted ? 'promoted-property-popup' : 'standard-property-popup'} ${isNightMode ? 'night-mode-popup' : ''}`}
              autoPan={true}
              autoPanPadding={[30, 50]}
              keepInView={true}
            >
              <PropertyPopup property={prop} onPopupClick={onPopupClick} />
            </Popup>
          </Marker>
        );
      })}
    </>
  );
};

export const Markers = React.memo(MarkersComponent);
