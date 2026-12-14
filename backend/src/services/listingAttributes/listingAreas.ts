import type { PropertyType } from '../../config/propertyTypes';
import { MAX_ATTRIBUTE_AREA } from '../../config/typeAttributes';

/**
 * A feed gives at most two areas: the size of the home (sqft, "size",
 * "povrsina") and the plot it stands on ("lot size", "zemljište"). The app
 * describes area by type: a house or villa by its land and building area, a
 * plot of land by its one area. This puts the feed's two numbers where the
 * listing's type keeps them; the model drops whatever its type doesn't have.
 */
export interface ListingAreas {
  sqft?: number;
  landArea?: number;
  buildingArea?: number;
}

const PLOTTED_TYPES = new Set<PropertyType>(['house', 'villa', 'luxury-villa', 'other']);

const area = (n: number | null | undefined, min: number): number | undefined =>
  n != null && Number.isFinite(n) && n >= min && n <= MAX_ATTRIBUTE_AREA ? n : undefined;

export const listingAreas = (type: PropertyType, size: number | null | undefined, plot: number | null | undefined): ListingAreas => {
  const building = area(size, 10);
  const land = area(plot, 1);
  if (type === 'land') return { sqft: building ?? land };
  if (!PLOTTED_TYPES.has(type)) return { sqft: building };
  return {
    sqft: building,
    ...(land !== undefined && { landArea: land }),
    ...(building !== undefined && { buildingArea: building }),
  };
};

/** Plot words after an area: "2860 m2 zemljište", "1.406 m² okućnice", "500 m2 plot". */
const PLOT_IN_TEXT_RE =
  /(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d{2,7})(?:,\d{1,2})?\s*(?:m2|m²|m\^2|sqm|kvadrata)\s+(?:zemlji[sš]t[aeu]?|okućnic[aeu]?|okucnic[aeu]?|placa?|parcel[aeu]?|dvori[sš]t[aeu]?|plot|land|garden|toka|truall|teren|parcela)\b/iu;

/** A plot size written in a title or description, or undefined. */
export const plotFromText = (text: string): number | undefined => {
  const m = text.match(PLOT_IN_TEXT_RE);
  if (!m) return undefined;
  const n = Number(m[1].replace(/\./g, ''));
  return area(n, 1);
};
