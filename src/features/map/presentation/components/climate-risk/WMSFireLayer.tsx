import { useEffect, useRef } from 'react';
import type React from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { useMapServices, FIRMS_WMS_PROXY_BASE } from '../../hooks/useMapServices';

// EFFIS Copernicus WMS endpoint (free, no API key needed, global fire data)
const EFFIS_WMS_URL = 'https://maps.effis.emergency.copernicus.eu/effis';

/**
 * WMS layer for EFFIS Copernicus Fire Weather Index.
 * Uses ecmwf007.fwi (today's fire danger forecast) - always has data globally.
 * If FIRMS proxy is available, shows active fire hotspots from NASA FIRMS instead.
 */
export const WMSFireLayer: React.FC<{ opacity: number }> = ({ opacity }) => {
  const map = useMap();
  const layerRef = useRef<L.TileLayer.WMS | null>(null);
  const { firms } = useMapServices();

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];

    let wmsLayer: L.TileLayer.WMS;

    if (firms) {
      // NASA FIRMS active fire hotspots via backend proxy (API key stays server-side)
      wmsLayer = L.tileLayer.wms(
        FIRMS_WMS_PROXY_BASE,
        {
          layers: 'fires_viirs_24',
          format: 'image/png',
          transparent: true,
          opacity,
          attribution: '&copy; <a href="https://firms.modaps.eosdis.nasa.gov/">NASA FIRMS</a>',
          version: '1.1.1',
        }
      );
    } else {
      // EFFIS Fire Weather Index (free, no key, always has data)
      const effisOptions: L.WMSOptions & { time: string } = {
        layers: 'ecmwf007.fwi',
        format: 'image/png',
        transparent: true,
        opacity,
        attribution: '&copy; <a href="https://effis.jrc.ec.europa.eu/">EFFIS Copernicus</a>',
        version: '1.1.1',
        time: today,
      };
      wmsLayer = L.tileLayer.wms(EFFIS_WMS_URL, effisOptions);
    }

    wmsLayer.addTo(map);
    layerRef.current = wmsLayer;

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [map, opacity, firms]);

  return null;
};
