import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { boxFromCorners, type BoundsBox, type FlyTarget } from './mapBounds';

/**
 * A country as a map destination: where to fly (its centre at its zoom) and
 * the area that stands for it (its bounding box). Null for a key the app does
 * not list, so callers simply do nothing.
 */

export const countryFlyTarget = (key: string): FlyTarget | null => {
    const country = BALKAN_COUNTRIES[key];
    return country ? { center: country.center, zoom: country.zoom } : null;
};

export const countryBox = (key: string): BoundsBox | null => {
    const country = BALKAN_COUNTRIES[key];
    return country ? boxFromCorners(country.bounds[0], country.bounds[1]) : null;
};

/** The English name to geocode with ("Budva, Montenegro"), or the key itself. */
export const countryName = (key: string): string => BALKAN_COUNTRIES[key]?.name || key;
