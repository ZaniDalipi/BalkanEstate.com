import { useMemo } from 'react';
import type { FeatureCollection, Geometry } from 'geojson';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import type { GeoJSONFeatureCollection } from '../../../data/suburbApi';
import { tessellateDistricts } from '../../../domain/districtTessellation';
import { priceRange } from '../../../domain/suburbMapColors';
import {
  describeShape, suburbsCenter, withOfficialPrice, type ShapeGeometry, type ShapeProps,
} from '../../../domain/suburbMatching';

export type PriceMode = 'ai' | 'official';

export interface DistrictProps {
  suburb: SuburbEntry;
  featureIndex: number;
}

/** Keep fallback areas near their centre (see districtTessellation). */
const FALLBACK_REACH = { factor: 1.6, minKm: 0.6, maxKm: 3.5 };

interface Options {
  suburbs: SuburbEntry[];
  cityAvgPricePerSqm: number;
  geoData?: GeoJSONFeatureCollection;
  officialAvgPrice?: number;
  priceMode: PriceMode;
}

/**
 * Everything the neighbourhood map draws: the prices in play, the heat scale's
 * ends, the OSM shapes paired with neighbourhoods, and — when the backend has
 * no shapes — the city partitioned around the neighbourhood centres.
 */
export function useSuburbMapData({ suburbs, cityAvgPricePerSqm, geoData, officialAvgPrice, priceMode }: Options) {
  const hasOfficialData = officialAvgPrice != null && officialAvgPrice > 0;
  const official = priceMode === 'official' && hasOfficialData;

  const effectiveSuburbs = useMemo(
    () => (official ? withOfficialPrice(suburbs, officialAvgPrice as number) : suburbs),
    [suburbs, official, officialAvgPrice],
  );

  const range = useMemo(
    () => priceRange(effectiveSuburbs.map((s) => s.stats.avgPricePerSqm), cityAvgPricePerSqm),
    [effectiveSuburbs, cityAvgPricePerSqm],
  );
  const center = useMemo(() => suburbsCenter(suburbs), [suburbs]);

  const shapes = useMemo<FeatureCollection<Geometry, ShapeProps> | null>(() => {
    if (!geoData?.features.length) return null;
    return {
      type: 'FeatureCollection',
      features: geoData.features.map((f, idx) => ({
        type: 'Feature' as const,
        id: f.id,
        geometry: f.geometry as unknown as Geometry,
        properties: describeShape(
          { geometry: f.geometry as unknown as ShapeGeometry, properties: f.properties },
          idx,
          effectiveSuburbs,
        ),
      })),
    };
  }, [geoData, effectiveSuburbs]);

  // Nearest-centre partition: contiguous, non-overlapping areas. Recomputed
  // only when the centres change — prices do not move a boundary.
  const districts = useMemo<FeatureCollection<Geometry, DistrictProps>>(() => {
    const cells = tessellateDistricts(
      effectiveSuburbs.map((suburb, featureIndex) => ({ center: suburb.center, payload: { suburb, featureIndex } })),
      { reach: FALLBACK_REACH },
    );
    return {
      type: 'FeatureCollection',
      features: cells.map((cell) => ({
        type: 'Feature' as const,
        geometry: { type: 'Polygon', coordinates: [cell.ring] } as Geometry,
        properties: cell.payload,
      })),
    };
  }, [effectiveSuburbs]);

  const usingRealBoundaries = shapes != null && shapes.features.length > 0;
  const hasEstimatedEdges = usingRealBoundaries && shapes.features.some((f) => f.properties.approximate);

  return { hasOfficialData, official, range, center, shapes, districts, usingRealBoundaries, hasEstimatedEdges };
}
