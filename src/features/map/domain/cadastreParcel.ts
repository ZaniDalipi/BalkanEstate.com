/**
 * Cadastre parcels as the national WFS/WMS servers describe them. Each country
 * names the same fields differently (INSPIRE, national schemas), so the reader
 * tries the known names in order.
 */

export type CadastreProps = Record<string, unknown>;

export interface CadastreFeature {
  type?: string;
  properties?: CadastreProps | null;
  geometry?: unknown;
}

export interface ParcelFields {
  parcelId: string;
  area: string;
  label: string;
  municipality: string;
}

const ID_KEYS = ['nationalCadastralReference', 'inspireId', 'id', 'ID', 'gml_id', 'PARCEL_ID', 'parcel_id', 'fid'];
const AREA_KEYS = ['areaValue', 'area', 'AREA', 'Area', 'surface', 'SURFACE'];
const LABEL_KEYS = ['label', 'LABEL', 'name', 'NAME'];
const MUNICIPALITY_KEYS = ['administrativeUnit', 'municipality', 'MUNICIPALITY', 'KO_NAME', 'cadastralZoning'];

/** The first truthy value among `keys`, as text ('' when none). */
const firstOf = (props: CadastreProps, keys: string[]): string => {
  for (const key of keys) {
    const value = props[key];
    if (value) return String(value);
  }
  return '';
};

/** The parcel's id, area, label and municipality, '' where the server gave none. */
export function parcelFields(props: CadastreProps): ParcelFields {
  return {
    parcelId: firstOf(props, ID_KEYS),
    area: firstOf(props, AREA_KEYS),
    label: firstOf(props, LABEL_KEYS),
    municipality: firstOf(props, MUNICIPALITY_KEYS),
  };
}

/** Keys `parcelFields` reads, plus geometry noise: not repeated as extra rows. */
const SHOWN_KEYS = new Set([...ID_KEYS, ...AREA_KEYS, ...LABEL_KEYS, ...MUNICIPALITY_KEYS, 'bbox', 'geometry']);

/** Up to `limit` other properties worth showing, as [key, value] pairs. */
export function extraParcelEntries(props: CadastreProps, limit = 6): [string, unknown][] {
  return Object.entries(props).filter(([key]) => !SHOWN_KEYS.has(key)).slice(0, limit);
}

/**
 * A parcel read from a GML/XML GetFeatureInfo answer (servers that ignore the
 * JSON format request). Basic extraction: id, area, label and municipality.
 */
export function featuresFromGml(text: string): CadastreFeature[] {
  if (text.includes('numberReturned="0"')) return [];
  const idMatch = text.match(/(?:nationalCadastralReference|inspireId|gml:id|PARCEL_ID|fid)(?:>|=")([^<"]+)/);
  const areaMatch = text.match(/(?:areaValue|area|AREA|surface)>([^<]+)/);
  const labelMatch = text.match(/(?:label|LABEL|name|NAME)>([^<]+)/);
  const municMatch = text.match(/(?:administrativeUnit|municipality|MUNICIPALITY|KO_NAME)>([^<]+)/);
  if (!idMatch && !areaMatch) return [];
  return [{
    properties: {
      ...(idMatch ? { id: idMatch[1] } : {}),
      ...(areaMatch ? { area: areaMatch[1] } : {}),
      ...(labelMatch ? { label: labelMatch[1] } : {}),
      ...(municMatch ? { municipality: municMatch[1] } : {}),
    },
  }];
}
