import React, { useCallback } from 'react';
import { GeoJSON } from 'react-leaflet';
import type { Layer, LeafletMouseEvent, GeoJSON as GeoJSONLayer, PathOptions } from 'leaflet';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import { CHORO, labelHtml, paletteColor, priceToColor } from '../../../domain/suburbMapColors';
import type { ShapeProps } from '../../../domain/suburbMatching';
import { LABEL_TOOLTIP } from './SuburbLabelStyles';

interface Props {
  data: FeatureCollection<Geometry, ShapeProps>;
  suburbs: SuburbEntry[];
  selectedSuburb: SuburbEntry | null;
  onSuburbSelect: (suburb: SuburbEntry | null) => void;
  official: boolean;
  range: { min: number; max: number };
  layerKey: string;
}

/** OpenStreetMap shapes: palette or heat colour, dashed edges where estimated. */
const ShapeLayer: React.FC<Props> = ({ data, suburbs, selectedSuburb, onSuburbSelect, official, range, layerKey }) => {
  const fillFor = useCallback(
    (featureIndex: number, pricePerSqm: number | null): string => {
      if (official) return pricePerSqm != null ? priceToColor(pricePerSqm, range.min, range.max) : CHORO.noData;
      return paletteColor(featureIndex);
    },
    [official, range],
  );

  const style = useCallback(
    (feature?: Feature<Geometry, ShapeProps>): PathOptions => {
      if (!feature) return {};
      const { pricePerSqm, suburbName, featureIndex, approximate } = feature.properties;
      const isSelected = selectedSuburb?.name === suburbName;
      return {
        fillColor: fillFor(featureIndex, pricePerSqm),
        fillOpacity: isSelected ? 0.92 : 0.7,
        color: isSelected ? '#1a1a1a' : 'rgba(255,255,255,0.85)',
        weight: isSelected ? 3 : 1.5,
        dashArray: approximate && !isSelected ? '5 4' : undefined,
        opacity: 1,
      };
    },
    [selectedSuburb, fillFor],
  );

  const onEachFeature = useCallback(
    (feature: Feature<Geometry, ShapeProps>, layer: Layer) => {
      const { osmName, osmNameEn, pricePerSqm, suburbName, featureIndex } = feature.properties;
      // The neighbourhood's name when matched; the OSM names otherwise.
      layer.bindTooltip(labelHtml(suburbName ?? osmName, suburbName ? null : osmNameEn, pricePerSqm), LABEL_TOOLTIP);
      layer.on('click', () => {
        onSuburbSelect(suburbName ? suburbs.find((s) => s.name === suburbName) ?? null : null);
      });
      layer.on('mouseover', (e: LeafletMouseEvent) => {
        (e.target as GeoJSONLayer).setStyle({ fillOpacity: 0.95, weight: 3, color: '#1a1a1a' });
      });
      layer.on('mouseout', (e: LeafletMouseEvent) => {
        const isSelected = selectedSuburb?.name === suburbName;
        (e.target as GeoJSONLayer).setStyle({
          fillColor: fillFor(featureIndex, pricePerSqm),
          fillOpacity: isSelected ? 0.92 : 0.7,
          color: isSelected ? '#1a1a1a' : 'rgba(255,255,255,0.85)',
          weight: isSelected ? 3 : 1.5,
        });
      });
    },
    [onSuburbSelect, suburbs, fillFor, selectedSuburb],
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

export default ShapeLayer;
