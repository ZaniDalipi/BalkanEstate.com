/**
 * Put one neighbourhood's facts together from the pieces fetched for it.
 */

import { areaKm2 } from '../planarGeometry';
import { listingName } from '../neighbourhoodList';
import type { GeoJSONFeature } from '../overpassToGeoJSON';
import type { AreaGeometry } from '../types';
import type { AmenityCounts } from './amenityCategories';
import type { NeighbourhoodFacts } from './types';
import { commonsPageUrl, commonsThumbUrl, type WikidataFacts, type WikiSummary } from './wikiParsing';

export interface WikiPieces {
  wikidata: WikidataFacts | null;
  summaries: WikiSummary[];
}

export function assembleFacts(
  feature: GeoJSONFeature,
  amenities: AmenityCounts | null,
  wiki: WikiPieces,
): NeighbourhoodFacts {
  const p = feature.properties;
  const osmPopulation = typeof p.population === 'number' && p.population > 0 ? p.population : null;
  const wdPopulation = wiki.wikidata?.population ?? null;

  const thumb = wiki.summaries.find(s => s.thumbnail)?.thumbnail ?? null;
  const summaryWithThumb = wiki.summaries.find(s => s.thumbnail);
  const image = thumb && summaryWithThumb
    ? { url: thumb, pageUrl: summaryWithThumb.url }
    : wiki.wikidata?.imageFile
      ? { url: commonsThumbUrl(wiki.wikidata.imageFile), pageUrl: commonsPageUrl(wiki.wikidata.imageFile) }
      : null;

  const osmType = typeof p.osm_type === 'string' ? p.osm_type : 'relation';

  return {
    name: listingName(p).name,
    areaKm2: Math.round(areaKm2(feature.geometry as AreaGeometry) * 100) / 100,
    areaIsEstimated: p.approximate === true,
    population: osmPopulation ?? wdPopulation,
    populationSource: osmPopulation ? 'osm' : wdPopulation ? 'wikidata' : null,
    amenities,
    summaries: wiki.summaries.map(({ lang, text, url }) => ({ lang, text, url })),
    image,
    osmUrl: `https://www.openstreetmap.org/${osmType}/${String(p.osm_id ?? '')}`,
  };
}
