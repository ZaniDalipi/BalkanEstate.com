import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { getCadastreLayerForLocation, CADASTRE_MIN_ZOOM, type CadastreLayerConfig } from '@/src/shared/map/cadastreLayers';
import { useLatestRef } from '@/src/shared/hooks/useLatestRef';
import type { CadastreFeature, CadastreProps } from '../../domain/cadastreParcel';
import { parcelPopup } from './cadastre/parcelPopup';
import { PARCEL_STYLE, SELECTED_PARCEL_STYLE } from './cadastre/parcelStyles';
import { useCadastreWms } from './cadastre/useCadastreWms';
import { useWfsParcels } from './cadastre/useWfsParcels';
import { lookupWmsParcel } from './cadastre/lookupWmsParcel';

/** What a parcel click hands to `onParcelSelect`. */
export interface ParcelSelection {
  properties: CadastreProps | null | undefined;
  geometry: unknown;
  bounds?: L.LatLngBounds;
  clickLatLng?: L.LatLng;
}

/** A parcel's polygon on the map, with the feature it was drawn from. */
type ParcelPath = L.Path & { feature?: CadastreFeature };

export interface SelectableCadastreLayerProps {
  enabled: boolean;
  opacity?: number;
  minZoom?: number;
  onParcelSelect?: (parcelData: ParcelSelection) => void;
}

/**
 * Interactive cadastre layer that uses WFS for selectable parcels
 * Falls back to WMS if WFS is not available
 */
export const SelectableCadastreLayer: React.FC<SelectableCadastreLayerProps> = ({
  enabled,
  opacity = 1,
  minZoom = CADASTRE_MIN_ZOOM,
  onParcelSelect,
}) => {
  const map = useMap();
  const [currentZoom, setCurrentZoom] = useState(map.getZoom());
  const [currentLayer, setCurrentLayer] = useState<CadastreLayerConfig | undefined>(undefined);
  const [selectedParcel, setSelectedParcel] = useState<CadastreFeature | null>(null);
  const parcelsLayerRef = useRef<L.GeoJSON | null>(null);
  const { wmsLayerRef, createWMSLayer } = useCadastreWms(map, currentLayer, enabled, opacity);

  // Track map events
  useMapEvents({
    zoomend: () => {
      setCurrentZoom(map.getZoom());
    },
    moveend: () => {
      updateCurrentLayer();
      if (enabled && currentZoom >= minZoom) {
        loadParcelsForBounds();
      }
    },
    click: (e) => {
      handleMapClick(e);
    },
  });

  const updateCurrentLayer = useCallback(() => {
    const center = map.getCenter();
    const layer = getCadastreLayerForLocation(center.lat, center.lng);
    setCurrentLayer(layer);
  }, [map]);

  const handleParcelSelect = (feature: CadastreFeature, layer: L.Layer) => {
    setSelectedParcel(feature);

    // Highlight selected parcel
    parcelsLayerRef.current?.eachLayer((l) => {
      const parcelLayer = l as ParcelPath;
      const isSelected = parcelLayer.feature?.properties?.id === feature.properties?.id;
      parcelLayer.setStyle(isSelected ? SELECTED_PARCEL_STYLE : PARCEL_STYLE);
    });

    onParcelSelect?.({
      properties: feature.properties,
      geometry: feature.geometry,
      bounds: (layer as L.Polygon).getBounds(),
    });

    layer.bindPopup(parcelPopup(feature.properties ?? {})).openPopup();
  };

  // Called from the parcel layer's handlers and the WFS fallback: always this render's versions.
  const createWMSLayerRef = useLatestRef(createWMSLayer);
  const handleParcelSelectRef = useLatestRef(handleParcelSelect);

  const loadParcelsForBounds = useWfsParcels({
    map,
    currentLayer,
    enabled,
    selectedParcel,
    parcelsLayerRef,
    handleParcelSelectRef,
    createWMSLayerRef,
  });

  const handleMapClick = async (e: L.LeafletMouseEvent) => {
    // If we have WFS parcels, just deselect
    if (parcelsLayerRef.current) {
      if (selectedParcel) {
        setSelectedParcel(null);
        parcelsLayerRef.current.eachLayer((layer) => {
          (layer as L.Path).setStyle(PARCEL_STYLE);
        });
      }
      return;
    }

    // If we only have WMS layer, use GetFeatureInfo for parcel selection
    if (wmsLayerRef.current && currentLayer && enabled) {
      try {
        const feature = await lookupWmsParcel(map, currentLayer, e.latlng);
        if (feature) {
          // Create a temporary marker/popup for the selected parcel
          L.popup().setLatLng(e.latlng).setContent(parcelPopup(feature.properties ?? {})).openOn(map);
          setSelectedParcel(feature);
          onParcelSelect?.({ properties: feature.properties, geometry: feature.geometry, clickLatLng: e.latlng });
        }
      } catch {
        // A failed lookup leaves the map as it was.
      }
    }
  };

  // Initialize
  useEffect(() => {
    updateCurrentLayer();
  }, [updateCurrentLayer]);

  // Load parcels when dependencies change
  useEffect(() => {
    if (enabled && currentZoom >= minZoom && currentLayer) {
      loadParcelsForBounds();
    } else {
      // Cleanup when disabled
      if (parcelsLayerRef.current) {
        map.removeLayer(parcelsLayerRef.current);
        parcelsLayerRef.current = null;
      }
      if (wmsLayerRef.current) {
        map.removeLayer(wmsLayerRef.current);
        wmsLayerRef.current = null;
      }
      setSelectedParcel(null);
    }
  }, [enabled, currentZoom, minZoom, currentLayer, loadParcelsForBounds, map, wmsLayerRef]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (parcelsLayerRef.current) map.removeLayer(parcelsLayerRef.current);
      if (wmsLayerRef.current) map.removeLayer(wmsLayerRef.current);
    };
  }, [map, wmsLayerRef]);

  return null;
};

export default SelectableCadastreLayer;
