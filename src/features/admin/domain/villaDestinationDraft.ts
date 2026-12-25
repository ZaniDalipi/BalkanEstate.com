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

/** What a saved destination row holds (the fields the draft round-trips). */
export interface DestinationRowFields {
    _id: string;
    name: string;
    query: string;
    country: string;
    lat: number;
    lng: number;
    zoom: number;
    displayOrder: number;
    isActive: boolean;
    imageUrl?: string;
    imagePublicId?: string;
    imageCredit?: string;
    imageCreditUrl?: string;
    imageCity?: string;
    imageCountry?: string;
}

/** A saved row as an editable draft: numbers become strings, missing texts empty. */
export const draftFromRow = <R extends DestinationRowFields>(row: R) => ({
    ...row,
    lat: String(row.lat), lng: String(row.lng), zoom: String(row.zoom), displayOrder: String(row.displayOrder),
    imageCity: row.imageCity ?? '', imageCountry: row.imageCountry ?? '', imageUrl: row.imageUrl ?? '',
    imagePublicId: row.imagePublicId ?? '', imageCredit: row.imageCredit ?? '', imageCreditUrl: row.imageCreditUrl ?? '',
});

/** The body sent to save a draft: trimmed texts, numbers, and blanks left out or emptied. */
export const destinationBody = (draft: DestinationDraft) => ({
    name: draft.name.trim(),
    query: draft.query.trim(),
    country: draft.country.trim(),
    imageUrl: draft.imageUrl || undefined,
    imagePublicId: draft.imagePublicId || undefined,
    imageCredit: draft.imageCredit || '',
    imageCreditUrl: draft.imageCreditUrl || '',
    imageCity: draft.imageCity.trim() || undefined,
    imageCountry: draft.imageCountry.trim() || undefined,
    lat: Number(draft.lat),
    lng: Number(draft.lng),
    zoom: Number(draft.zoom),
    displayOrder: Number(draft.displayOrder),
    isActive: draft.isActive,
});

/** A row with a draft's edits applied, as the list shows it before the server answers. */
export const withDraftApplied = <R extends DestinationRowFields>(row: R, draft: DestinationDraft): R => ({
    ...row,
    name: draft.name.trim(),
    query: draft.query.trim(),
    country: draft.country.trim(),
    lat: Number(draft.lat),
    lng: Number(draft.lng),
    zoom: Number(draft.zoom),
    displayOrder: Number(draft.displayOrder),
    isActive: draft.isActive,
});

/** How many of the shipped destination queries no row has yet. */
export const missingDestinationCount = (rows: { query: string }[], shippedQueries: string[]): number => {
    const present = new Set(rows.map(r => r.query));
    return shippedQueries.filter(q => !present.has(q)).length;
};
