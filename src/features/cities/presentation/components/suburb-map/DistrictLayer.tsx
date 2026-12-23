import React, { useCallback } from 'react';
import { GeoJSON } from 'react-leaflet';
import type { Layer, LeafletMouseEvent, GeoJSON as GeoJSONLayer, PathOptions } from 'leaflet';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import { labelHtml, paletteColor, priceToColor } from '../../../domain/suburbMapColors';
import type { DistrictProps } from './useSuburbMapData';
import { LABEL_TOOLTIP } from './SuburbLabelStyles';

interface Props {
  data: FeatureCollection<Geometry, DistrictProps>;
  selectedSuburb: SuburbEntry | null;
  onSuburbSelect: (suburb: SuburbEntry | null) => void;
  official: boolean;
  range: { min: number; max: number };
  layerKey: string;
}

/** The fallback areas the map draws itself when there are no OSM shapes. */
const DistrictLayer: React.FC<Props> = ({ data, selectedSuburb, onSuburbSelect, official, range, layerKey }) => {
  const style = useCallback(
    (feature?: Feature<Geometry, DistrictProps>): PathOptions => {
      if (!feature) return {};
      const { suburb, featureIndex } = feature.properties;
      const isSelected = selectedSuburb?.name === suburb.name;
      return {
        fillColor: official
          ? priceToColor(suburb.stats.avgPricePerSqm, range.min, range.max)
          : paletteColor(featureIndex),
        fillOpacity: isSelected ? 0.85 : 0.6,
        color: isSelected ? '#1a1a1a' : 'rgba(255,255,255,0.9)',
        weight: isSelected ? 3 : 1.5,
        opacity: 1,
      };
    },
    [selectedSuburb, range, official],
  );

  const onEachFeature = useCallback(
    (feature: Feature<Geometry, DistrictProps>, layer: Layer) => {
      const { suburb } = feature.properties;
      layer.bindTooltip(labelHtml(suburb.name, null, suburb.stats.avgPricePerSqm), LABEL_TOOLTIP);
      layer.on('click', () => onSuburbSelect(suburb));
      layer.on('mouseover', (e: LeafletMouseEvent) => {
        (e.target as GeoJSONLayer).setStyle({ fillOpacity: 0.9, weight: 3, color: '#1a1a1a' });
      });
      layer.on('mouseout', (e: LeafletMouseEvent) => {
        (e.target as GeoJSONLayer).setStyle(style(feature));
      });
    },
    [onSuburbSelect, style],
  );

  return (
    <GeoJSON
      key={layerKey}
      data={data as unknown as FeatureCollection}
      style={style as unknown as (f?: Feature<Geometry, Record<string, unknown>>) => PathOptions}
      onEachFeature={onEachFeature as unknown as (f: Feature<Geometry, Record<string, unknown>>, l: Layer) => void}
    />
  );
};

export default DistrictLayer;
