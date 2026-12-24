/** geo: what other modules may use. */
export { AirQualityUnavailableError, getSeasonalAirQuality } from './application/airQualityService';
export { getCityGeoData } from './application/geoDataService';
export { getNeighbourhoodFacts } from './application/neighbourhoodFactsService';
export { foldPlaceName } from './application/placeAddress';
export { SurroundingsUnavailableError, getSurroundingsWithin } from './application/surroundings/surroundingsService';
export { warmSurroundings } from './application/surroundings/surroundingsWarmer';
export { neighbourhoodsFromFeatures } from './domain/neighbourhoods/neighbourhoodList';
export {
  calculateDistanceKm,
  geocodeAddress,
  geocodeAddressWithRateLimit,
  geocodeAgency,
  geocodeFreeformLocation,
  geocodeFreeformWithRateLimit,
  geocodeProperty,
} from './infrastructure/geocodingService';
