// Suburb data types for the interactive choropleth map feature

export interface SuburbStats {
  avgPricePerSqm: number;
  priceVsCityAvg: number; // % difference vs city avg (positive = above, negative = below)
  priceGrowthYoY: number;
  medianPrice: number;
  rentalYield: number;
  demandScore: number; // 0-100
  listingsCount: number;
  daysOnMarket: number;
  propertyMix: { apartments: number; houses: number; commercial: number };
  highlights: string[];
}

export interface SuburbEntry {
  name: string;
  nameLocal?: string;
  center: { lat: number; lng: number };
  polygon: { type: 'Polygon'; coordinates: number[][][] };
  stats: SuburbStats;
  rank: number; // 1 = most expensive / premium
  /** A page tied to this neighbourhood: its Wikipedia article, Wikidata item or OpenStreetMap object. */
  sourceUrl?: string;
  /** True when OpenStreetMap has only a point and the outline was derived. */
  approximate?: boolean;
}

export interface SuburbData {
  _id?: string;
  city: string;
  country: string;
  countryCode: string;
  suburbs: SuburbEntry[];
  cityAvgPricePerSqm: number;
  lastUpdated: string;
  dataSource: 'gemini' | 'fallback' | 'research';
  /** Where the neighbourhood names and centres came from. */
  neighbourhoodSource?: 'osm' | 'curated';
  officialSourceName?: string;
  officialSourceUrl?: string;
}

export type AmenityCategory =
  | 'education' | 'healthcare' | 'groceries' | 'dining' | 'parks' | 'transit' | 'beaches';

/** Facts about one neighbourhood, each from a named source (see backend neighbourhoodFactsService). */
export interface NeighbourhoodFacts {
  /** Same name as the suburb entry. */
  name: string;
  areaKm2: number;
  /** True when the outline is estimated, so its area is too. */
  areaIsEstimated: boolean;
  population: number | null;
  populationSource: 'osm' | 'wikidata' | null;
  /** Counts inside the neighbourhood, from OpenStreetMap; null when unavailable. */
  amenities: Record<AmenityCategory, number> | null;
  summaries: Array<{ lang: string; text: string; url: string }>;
  image: { url: string; pageUrl: string } | null;
  osmUrl: string;
}
