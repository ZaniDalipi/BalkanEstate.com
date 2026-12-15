/**
 * The valuation form's values and the rules that turn them into a request.
 * Pure: no React, no i18n (labels are looked up by key in presentation/).
 */
import type { Furnishing, PropertyCondition, PropertyType, ValuationInput, ViewType } from './valuation';

/** Where the property is, as picked from the geocoder. */
export interface PickedPlace {
  address: string;
  city: string;
  country: string;
  lat?: number;
  lng?: number;
}

export const ROOM_FIELDS = ['beds', 'baths', 'livingRooms', 'kitchens', 'diningRooms', 'toilets', 'storageRooms', 'offices'] as const;
export type RoomField = typeof ROOM_FIELDS[number];

export const AMENITY_FIELDS = ['hasBalcony', 'hasGarden', 'hasElevator', 'hasParking', 'hasPool'] as const;
export type AmenityField = typeof AMENITY_FIELDS[number];

export type ValuationFormValues = PickedPlace & Record<RoomField, number> & Record<AmenityField, boolean> & {
  propertyType: PropertyType;
  sqft: number;
  yearBuilt?: number;
  condition?: PropertyCondition;
  viewTypes: ViewType[];
  furnishing?: Furnishing;
  floorNumber?: number;
  totalFloors?: number;
};

/** What a visitor starts from: an 80 m², two-bedroom apartment. */
export const INITIAL_FORM_VALUES: ValuationFormValues = {
  address: '', city: '', country: '', lat: undefined, lng: undefined,
  propertyType: 'apartment', sqft: 80,
  beds: 2, baths: 1, livingRooms: 1, kitchens: 1, diningRooms: 0, toilets: 0, storageRooms: 0, offices: 0,
  yearBuilt: undefined, condition: undefined, viewTypes: [], furnishing: undefined,
  hasBalcony: false, hasGarden: false, hasElevator: false, hasParking: false, hasPool: false,
  floorNumber: undefined, totalFloors: undefined,
};

/** A place and a size are required; everything else has a default. */
export const canSubmitValuation = (v: ValuationFormValues): boolean => !!(v.address && v.city && v.country && v.sqft);

/** The size field keeps digits only; an empty field is 0, anything else at least 1. */
export function parseSize(typed: string): number {
  const digits = typed.replace(/[^0-9]/g, '');
  return digits ? Math.max(1, parseInt(digits)) : 0;
}

/** An optional whole number from a number field (empty → undefined). */
export const parseOptionalInt = (typed: string): number | undefined => (typed ? parseInt(typed) : undefined);

export const totalRooms = (v: ValuationFormValues): number => ROOM_FIELDS.reduce((sum, field) => sum + v[field], 0);

/** Add a view, or remove it when already chosen. */
export const toggleView = (views: ViewType[], view: ViewType): ViewType[] =>
  views.includes(view) ? views.filter(v => v !== view) : [...views, view];

/** The request body, in the field order the API has always received. */
export function toValuationInput(v: ValuationFormValues, language: string): ValuationInput {
  return {
    address: v.address, city: v.city, country: v.country, lat: v.lat, lng: v.lng,
    propertyType: v.propertyType, sqft: v.sqft,
    beds: v.beds, baths: v.baths, livingRooms: v.livingRooms, kitchens: v.kitchens,
    diningRooms: v.diningRooms, toilets: v.toilets, storageRooms: v.storageRooms, offices: v.offices,
    yearBuilt: v.yearBuilt, condition: v.condition,
    viewTypes: v.viewTypes.length > 0 ? v.viewTypes : undefined,
    furnishing: v.furnishing,
    hasBalcony: v.hasBalcony, hasGarden: v.hasGarden, hasElevator: v.hasElevator, hasParking: v.hasParking, hasPool: v.hasPool,
    floorNumber: v.floorNumber, totalFloors: v.totalFloors,
    language,
  };
}
