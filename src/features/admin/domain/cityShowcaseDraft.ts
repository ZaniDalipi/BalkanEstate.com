/**
 * A home-page city panel as the admin form edits it.
 * Pure: no React, no requests.
 */
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';

/**
 * `displayOrder` is held as a string while editing so a half-typed "-" or "1."
 * is not coerced to NaN mid-keystroke and does not wipe the field.
 */
export interface CityShowcaseDraft {
    _id?: string;
    city: string;
    country: string;
    searchQuery: string;
    imageUrl: string;
    imagePublicId: string;
    /** Attribution line, e.g. "Photo by Jane Doe on Unsplash". Optional. */
    imageCredit: string;
    displayOrder: string;
    isActive: boolean;
}

export const emptyCityDraft = (order: number): CityShowcaseDraft => ({
    city: '', country: '', searchQuery: '',
    imageUrl: '', imagePublicId: '', imageCredit: '',
    displayOrder: String(order), isActive: true,
});

/** The 10 Balkan countries this app already treats as canonical, sorted for a select. */
export const COUNTRY_NAMES = Object.values(BALKAN_COUNTRIES)
    .map(c => c.name)
    .sort((a, b) => a.localeCompare(b));
