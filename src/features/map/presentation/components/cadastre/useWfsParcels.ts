import { useCallback } from 'react';
import type { MutableRefObject } from 'react';
import L from 'leaflet';
import type { CadastreLayerConfig } from '@/src/shared/map/cadastreLayers';
import type { CadastreFeature } from '../../../domain/cadastreParcel';
import { wfsParcelParams } from '../../../domain/cadastreRequests';
import { fetchWfsParcels } from '../../../data/cadastreApi';
import { HOVER_PARCEL_STYLE, PARCEL_LAYER_STYLE, UNHOVER_PARCEL_STYLE } from './parcelStyles';
import { viewEdges } from './viewEdges';

interface WfsParcelsOptions {
  map: L.Map;
  currentLayer: CadastreLayerConfig | undefined;
  enabled: boolean;
  selectedParcel: CadastreFeature | null;
  parcelsLayerRef: MutableRefObject<L.GeoJSON | null>;
  /** Always this render's handlers. */
  handleParcelSelectRef: MutableRefObject<(feature: CadastreFeature, layer: L.Layer) => void>;
  createWMSLayerRef: MutableRefObject<() => void>;
}

/**
 * Loads the parcels in view from the country's WFS as clickable, hoverable
 * polygons (replacing the last set), or falls back to the WMS tiles where
 * there is no WFS or it fails.
 */
export function useWfsParcels({
  map,
  currentLayer,
  enabled,
  selectedParcel,
  parcelsLayerRef,
  handleParcelSelectRef,
  createWMSLayerRef,
}: WfsParcelsOptions) {
  return useCallback(async () => {
    if (!currentLayer?.wfsUrl || !enabled) {
      createWMSLayerRef.current();
      return;
    }

    try {
      const geojson = await fetchWfsParcels(currentLayer.wfsUrl, wfsParcelParams(currentLayer.layers, viewEdges(map)));

      // Clear existing parcels layer
      if (parcelsLayerRef.current) {
        map.removeLayer(parcelsLayerRef.current);
      }

      // Create interactive GeoJSON layer
      const parcelsLayer = L.geoJSON(geojson as GeoJSON.GeoJsonObject, {
        style: PARCEL_LAYER_STYLE,
        onEachFeature: (feature, layer) => {
          layer.on('click', (e) => {
            e.originalEvent.stopPropagation();
            handleParcelSelectRef.current(feature, layer);
          });
          layer.on('mouseover', () => {
            (layer as L.Path).setStyle(HOVER_PARCEL_STYLE);
          });
          layer.on('mouseout', () => {
            if (selectedParcel?.properties?.id !== feature.properties?.id) {
              (layer as L.Path).setStyle(UNHOVER_PARCEL_STYLE);
            }
          });
        },
      });

      parcelsLayer.addTo(map);
      parcelsLayerRef.current = parcelsLayer;
    } catch {
      createWMSLayerRef.current();
    }
  }, [currentLayer, enabled, map, selectedParcel, createWMSLayerRef, handleParcelSelectRef, parcelsLayerRef]);
}
