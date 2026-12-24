/**
 * What a buyer asks about a neighbourhood, as OpenStreetMap tags.
 * Each category is one Overpass filter set; counts are per neighbourhood.
 */

export type AmenityCategory =
  | 'education' | 'healthcare' | 'groceries' | 'dining' | 'parks' | 'transit' | 'beaches';

export const AMENITY_CATEGORIES: ReadonlyArray<{ key: AmenityCategory; filters: string[] }> = [
  { key: 'education', filters: ['["amenity"~"^(school|kindergarten|college|university)$"]'] },
  { key: 'healthcare', filters: ['["amenity"~"^(hospital|clinic|doctors|dentist|pharmacy)$"]'] },
  { key: 'groceries', filters: ['["shop"~"^(supermarket|convenience|greengrocer|bakery|butcher)$"]', '["amenity"="marketplace"]'] },
  { key: 'dining', filters: ['["amenity"~"^(restaurant|cafe|bar|fast_food)$"]'] },
  { key: 'parks', filters: ['["leisure"~"^(park|playground|garden)$"]'] },
  { key: 'transit', filters: ['["highway"="bus_stop"]', '["railway"~"^(tram_stop|station|halt)$"]'] },
  { key: 'beaches', filters: ['["natural"="beach"]'] },
];

export type AmenityCounts = Record<AmenityCategory, number>;

export function emptyCounts(): AmenityCounts {
  return { education: 0, healthcare: 0, groceries: 0, dining: 0, parks: 0, transit: 0, beaches: 0 };
}
