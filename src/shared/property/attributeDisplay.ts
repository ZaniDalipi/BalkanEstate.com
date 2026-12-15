/**
 * How each type attribute is named and drawn, wherever it is shown.
 *
 * The companion to `typeAttributes`: that table says *which* attributes a
 * listing of a given type carries, this says what each one looks like to a
 * reader. Split that way so a page decides nothing on its own — it asks the
 * table what to show and asks this how to label it, and a shop, a garage and a
 * flat are then described consistently on the card, the detail page and
 * anywhere else without each surface reinventing the vocabulary.
 *
 * Every entry carries an English fallback next to its key so a locale that has
 * not caught up shows a real word rather than a dotted key path.
 */

import { PARKING_TYPES, type ParkingType, type TypeAttribute } from './typeAttributes';
import type { SoftIconName, SpecIllustrationName } from '../illustrations';

export interface AttributeDisplay {
  /** Translation key, resolved against the `property` namespace. */
  key: string;
  /** Shown when the active locale has no translation yet. */
  fallback: string;
  /** Small inline icon for compact lists (the detail page draws `illustration`). */
  icon: SoftIconName;
  /** The branded scene drawn for it on the detail page. */
  illustration: SpecIllustrationName;
  /** Printed after the value — areas are in m², counts have no unit. */
  unit?: string;
  /**
   * The value is a term to translate rather than a number to print. Its key is
   * `<valueKey>.<value>`, which is how the listing form already labels these.
   */
  valueKey?: string;
}

export const ATTRIBUTE_DISPLAY: Record<TypeAttribute, AttributeDisplay> = {
  beds: { key: 'features.bedrooms', fallback: 'Bedrooms', icon: 'bed', illustration: 'beds' },
  baths: { key: 'features.bathrooms', fallback: 'Bathrooms', icon: 'bath', illustration: 'baths' },
  livingRooms: { key: 'details.livingRoomPlural', fallback: 'Living rooms', icon: 'sofa', illustration: 'livingRooms' },
  kitchens: { key: 'details.kitchens', fallback: 'Kitchens', icon: 'kitchen', illustration: 'kitchen' },
  diningRooms: { key: 'details.diningRooms', fallback: 'Dining rooms', icon: 'kitchen', illustration: 'dining' },
  toilets: { key: 'details.toilets', fallback: 'Toilets (WC)', icon: 'bath', illustration: 'toilet' },
  storageRooms: { key: 'details.storageRooms', fallback: 'Storage rooms', icon: 'cube', illustration: 'storage' },
  offices: { key: 'details.offices', fallback: 'Offices', icon: 'desktop', illustration: 'office' },
  openPlanArea: { key: 'details.openPlanArea', fallback: 'Open-plan area', icon: 'area', illustration: 'openPlan', unit: 'm²' },
  landArea: { key: 'details.landArea', fallback: 'Land area', icon: 'tree', illustration: 'plot', unit: 'm²' },
  buildingArea: { key: 'details.buildingArea', fallback: 'Building area', icon: 'building', illustration: 'house', unit: 'm²' },
  grossArea: { key: 'details.grossArea', fallback: 'Gross area', icon: 'area', illustration: 'area', unit: 'm²' },
  netArea: { key: 'details.netArea', fallback: 'Net area', icon: 'ruler', illustration: 'area', unit: 'm²' },
  parking: { key: 'features.parking', fallback: 'Parking', icon: 'car', illustration: 'garage' },
  parkingType: {
    key: 'details.parkingType',
    fallback: 'Parking type',
    icon: 'car',
    illustration: 'garage',
    valueKey: 'details.parkingTypes',
  },
  floorNumber: { key: 'features.floor', fallback: 'Floor', icon: 'building', illustration: 'floors' },
  totalFloors: { key: 'features.floors', fallback: 'Floors', icon: 'elevator', illustration: 'floors' },
  hallways: { key: 'details.hallways', fallback: 'Hallways', icon: 'area', illustration: 'floors' },
  balconies: { key: 'details.balconies', fallback: 'Balconies', icon: 'balcony', illustration: 'balcony' },
  balconyArea: { key: 'details.balconyArea', fallback: 'Balcony area', icon: 'balcony', illustration: 'balcony', unit: 'm²' },
  terraces: { key: 'details.terraces', fallback: 'Terraces', icon: 'sun', illustration: 'balcony' },
  terraceArea: { key: 'details.terraceArea', fallback: 'Terrace area', icon: 'sun', illustration: 'balcony', unit: 'm²' },
  basementRooms: { key: 'details.basementRooms', fallback: 'Basement rooms', icon: 'cube', illustration: 'storage' },
  basementArea: { key: 'details.basementArea', fallback: 'Basement area', icon: 'cube', illustration: 'storage', unit: 'm²' },
  parkingArea: { key: 'details.parkingArea', fallback: 'Parking area', icon: 'car', illustration: 'garage', unit: 'm²' },
};

/** English names for the parking arrangements, used as translation fallbacks. */
export const PARKING_TYPE_FALLBACKS: Record<ParkingType, string> = {
  garage: 'Garage',
  underground: 'Underground',
  covered: 'Covered',
  outdoor: 'Outdoor',
};

/** True when `value` is one of the arrangements a parking space may have. */
export const isParkingTypeValue = (value: unknown): value is ParkingType =>
  typeof value === 'string' && (PARKING_TYPES as readonly string[]).includes(value);
