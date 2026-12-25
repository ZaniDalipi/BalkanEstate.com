import { useCallback, useRef } from 'react';
import L from 'leaflet';
import type { CadastreLayerConfig } from '@/src/shared/map/cadastreLayers';

/** The cadastre as WMS image tiles: used where the country has no WFS, or it fails. */
export function useCadastreWms(map: L.Map, currentLayer: CadastreLayerConfig | undefined, enabled: boolean, opacity: number) {
  const wmsLayerRef = useRef<L.TileLayer.WMS | null>(null);

  const createWMSLayer = useCallback(() => {
    if (!currentLayer || !enabled) return;

    if (wmsLayerRef.current) {
      map.removeLayer(wmsLayerRef.current);
    }

    const wmsParams = {
      layers: currentLayer.layers,
      format: 'image/png',
      transparent: true,
      version: '1.3.0',
      styles: 'default',
    };

    const wmsLayer = L.tileLayer.wms(currentLayer.wmsUrl, {
      ...wmsParams,
      opacity: opacity,
      attribution: currentLayer.attribution,
    });

    wmsLayer.addTo(map);
    wmsLayerRef.current = wmsLayer;
  }, [currentLayer, enabled, map, opacity]);

  return { wmsLayerRef, createWMSLayer };
}
