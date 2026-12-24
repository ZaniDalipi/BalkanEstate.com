/** The villa destination form's draft and the parsing of its map fields (pure). */

/** Where the map opens when neither the destination nor its country is known. */
export const FALLBACK_CENTRE = { lat: 42.0, lng: 21.0 } as const;

/** The zoom a destination gets when it has none yet — a town, not a continent. */
export const DEFAULT_ZOOM = 12;

/**
 * A coordinate field's value as a number, or null when it is empty or not yet
 * a number. Empty is not 0: 0/0 is a real point in the Gulf of Guinea, and
 * treating a blank field as pinned there is how a destination ends up with a
 * map that flies into the ocean.
 */
export const parseCoordinate = (value: string): number | null => {
    if (!value.trim()) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
};

/** Leaflet only has tiles for 1–20; anything else opens the map at the default. */
export const parseZoom = (value: string): number => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 1 && parsed <= 20 ? parsed : DEFAULT_ZOOM;
};

/**
 * Numbers are held as strings while editing so a half-typed "-" or "42."
 * doesn't get coerced to NaN mid-keystroke and wipe the field.
 */
export interface DestinationDraft {
    _id?: string;
    name: string;
    query: string;
    country: string;
    imageUrl: string;
    imagePublicId: string;
    /** Carried through edits so a name change cannot strip the photographer. */
    imageCredit: string;
    imageCreditUrl: string;
    imageCity: string;
    imageCountry: string;
    lat: string;
    lng: string;
    zoom: string;
    displayOrder: string;
    isActive: boolean;
}

export const emptyDraft = (order: number): DestinationDraft => ({
    name: '', query: '', country: '',
    imageUrl: '', imagePublicId: '', imageCredit: '', imageCreditUrl: '', imageCity: '', imageCountry: '',
    lat: '', lng: '', zoom: '12', displayOrder: String(order), isActive: true,
});
