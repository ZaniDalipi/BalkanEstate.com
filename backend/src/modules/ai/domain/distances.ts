import type { NeighbourhoodPlace } from './neighbourhoodPrompt';

/** Estimated distances in km; 999 means "not applicable or very far". */
export interface DistanceEstimate {
  distanceToCenter: number;
  distanceToSea: number;
  distanceToSchool: number;
  distanceToHospital: number;
}

export const DISTANCES_SCHEMA = {
  type: 'object',
  properties: {
    distanceToCenter: { type: 'number', description: 'Distance in km to city center/downtown' },
    distanceToSea: { type: 'number', description: 'Distance in km to nearest sea/beach (999 if landlocked)' },
    distanceToSchool: { type: 'number', description: 'Distance in km to nearest school' },
    distanceToHospital: { type: 'number', description: 'Distance in km to nearest hospital' },
  },
  required: ['distanceToCenter', 'distanceToSea', 'distanceToSchool', 'distanceToHospital'],
  additionalProperties: false,
};

export const distancesPrompt = ({ lat, lng, address, city, country }: NeighbourhoodPlace): string => `You are a geographic analyst specializing in property locations. Analyze the following property location and provide estimated distances to key amenities:

Property Address: ${address}
City: ${city}
Country: ${country}
Coordinates: ${lat}, ${lng}

Based on your knowledge of ${city}, ${country} and typical urban planning in the region, provide realistic distance estimates (in kilometers) to the following locations:

1. **distanceToCenter**: Distance to the city center/downtown area (main commercial/cultural hub)
2. **distanceToSea**: Distance to the nearest sea, beach, or major waterfront (if landlocked or very far, use 999 km as indicator)
3. **distanceToSchool**: Distance to the nearest primary or secondary school
4. **distanceToHospital**: Distance to the nearest hospital or major medical facility

Provide accurate estimates based on:
- The property's coordinates and address
- Typical infrastructure and amenities in ${city}
- Regional geography and city layout
- For sea distance: consider if the country/city is coastal or landlocked

Return ONLY a JSON object with the four distance values as numbers (in kilometers, rounded to 1 decimal place).
If a location type doesn't apply (e.g., sea for landlocked cities), use 999 to indicate "not applicable/very far".`;
