import { PROPERTY_TYPES } from '../../../shared/listing/propertyTypes';
import { flag, integer, number, oneOf, optional, text, type FieldsOf } from '../../../shared/validation';

/** What the quick estimate (`POST /valuations`) reads. Everything else that is sent is ignored. */
const place = () => text({ max: 200 });
const yesNo = () => optional(flag());

export const ESTIMATE_FIELDS = {
  address: place(), city: place(), country: place(),
  lat: optional(number({ min: -90, max: 90 })), lng: optional(number({ min: -180, max: 180 })),
  propertyType: oneOf(PROPERTY_TYPES),
  sqft: number({ min: 1, max: 100_000 }), beds: integer({ min: 0, max: 200 }), baths: number({ min: 0, max: 200 }),
  yearBuilt: optional(integer({ min: 1000, max: 2100 })),
  floorNumber: optional(integer({ min: -20, max: 300 })), totalFloors: optional(integer({ min: 0, max: 300 })),
  condition: optional(oneOf(['new', 'excellent', 'good', 'fair', 'needs-renovation'])),
  viewType: optional(oneOf(['sea', 'mountain', 'city', 'park', 'garden', 'street'])),
  energyRating: optional(oneOf(['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'])),
  furnishing: optional(oneOf(['furnished', 'semi-furnished', 'unfurnished'])),
  hasBalcony: yesNo(), hasGarden: yesNo(), hasElevator: yesNo(), hasParking: yesNo(), hasPool: yesNo(),
  language: optional(text({ max: 30 })),
};
export type EstimateInput = FieldsOf<typeof ESTIMATE_FIELDS>;
