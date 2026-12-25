import { useEffect, useState } from 'react';
import { useMap } from 'react-leaflet';
import type { MapBounds } from '../../hooks/useOpenMeteoGrid';

/** The map's current bounds, updated after each move. */
export function useMapBounds(): MapBounds | null {
  const map = useMap();
  const [bounds, setBounds] = useState<MapBounds | null>(null);

  useEffect(() => {
    const update = () => {
      const b = map.getBounds();
      setBounds({
        north: b.getNorth(),
        south: b.getSouth(),
        east: b.getEast(),
        west: b.getWest(),
      });
    };
    update();
    map.on('moveend', update);
    return () => { map.off('moveend', update); };
  }, [map]);

  return bounds;
}
