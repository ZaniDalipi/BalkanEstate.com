/**
 * CitySuburbMap
 *
 * Interactive neighbourhood map.
 * • Default view: each district gets a distinct palette color
 * • Official toggle: switches to choropleth (low→high price heat scale)
 * • Permanent name + price labels on every polygon (no hover required)
 *
 * Shapes come from OpenStreetMap via the backend: mapped neighbourhood areas
 * as drawn, and point-only neighbourhoods as the built-up ground nearest to
 * them (flagged `approximate`, drawn with dashed edges). Only when the backend
 * has no shapes at all does the map partition the city itself
 * (`districtTessellation`), each area kept within reach of its centre so it
 * cannot run out over the sea. The badge says which is on screen.
 */

import React, { useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer } from 'react-leaflet';
import { useTranslation } from 'react-i18next';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import type { GeoJSONFeatureCollection } from '../../../data/suburbApi';
import { getTileLayer } from '@/src/shared/map/mapStyles';
import { SUBURB_MAP_HEIGHT } from './suburbMapHeight';
import { useSuburbMapData, type PriceMode } from './useSuburbMapData';
import ShapeLayer from './ShapeLayer';
import DistrictLayer from './DistrictLayer';
import FitBounds from './FitBounds';
import SuburbMapLegend from './SuburbMapLegend';
import SuburbLabelStyles from './SuburbLabelStyles';
import { BoundaryBadge, PriceModeToggle, SelectedSuburbBadge } from './SuburbMapOverlays';

export interface CitySuburbMapProps {
  suburbs: SuburbEntry[];
  cityAvgPricePerSqm: number;
  selectedSuburb: SuburbEntry | null;
  onSuburbSelect: (suburb: SuburbEntry | null) => void;
  geoData?: GeoJSONFeatureCollection;
  officialAvgPrice?: number;
  officialSource?: string;
}

const CitySuburbMap: React.FC<CitySuburbMapProps> = ({
  suburbs, cityAvgPricePerSqm, selectedSuburb, onSuburbSelect, geoData, officialAvgPrice, officialSource = 'BIS',
}) => {
  const { t } = useTranslation();
  const [priceMode, setPriceMode] = useState<PriceMode>('ai');
  const map = useSuburbMapData({ suburbs, cityAvgPricePerSqm, geoData, officialAvgPrice, priceMode });

  // Label-free light base: the polygons carry the labels. Resolved through the
  // shared config so a missing provider key falls back to a keyless source.
  const base = getTileLayer('choropleth');

  if (!suburbs.length) {
    return (
      <div className={`${SUBURB_MAP_HEIGHT} flex items-center justify-center bg-neutral-100 rounded-xl`}>
        <p className="text-neutral-400 text-sm">{t('exploreCities:ui.citySuburbMap.noSuburbDataAvailable', 'No suburb data available')}</p>
      </div>
    );
  }

  const layerKey = `${selectedSuburb?.name ?? 'none'}-${priceMode}`;
  const layerProps = { selectedSuburb, onSuburbSelect, official: map.official, range: map.range };

  return (
    <div className={`relative rounded-xl overflow-hidden shadow-md border border-neutral-100 ${SUBURB_MAP_HEIGHT}`}>
      {map.hasOfficialData && <PriceModeToggle mode={priceMode} onChange={setPriceMode} officialSource={officialSource} />}
      <BoundaryBadge real={map.usingRealBoundaries} estimatedEdges={map.hasEstimatedEdges} />

      <MapContainer
        center={map.center}
        zoom={12}
        style={{ width: '100%', height: '100%' }}
        scrollWheelZoom={true}
        touchZoom={true}
        zoomControl={true}
        attributionControl={false}
      >
        <TileLayer url={base.url} attribution={base.attribution} maxNativeZoom={base.maxNativeZoom} maxZoom={base.maxZoom} />
        {map.usingRealBoundaries && map.shapes ? (
          <ShapeLayer data={map.shapes} suburbs={suburbs} layerKey={`geo-${layerKey}`} {...layerProps} />
        ) : (
          <DistrictLayer data={map.districts} layerKey={`district-${layerKey}`} {...layerProps} />
        )}
        <FitBounds geoData={map.usingRealBoundaries ? geoData : map.districts} />
      </MapContainer>

      <SuburbMapLegend
        official={map.official}
        officialSource={officialSource}
        range={map.range}
        real={map.usingRealBoundaries}
        estimatedEdges={map.hasEstimatedEdges}
      />
      {selectedSuburb && <SelectedSuburbBadge suburb={selectedSuburb} />}
      <SuburbLabelStyles />
    </div>
  );
};

export default CitySuburbMap;
