import type * as React from 'react';
import type { TFunction } from 'i18next';
import { resolveConstruction } from '@/shared/property/construction';
import { statsForType, type StatKey } from '@/shared/property/typeAttributes';
import { resolveDisplayArea } from '@/shared/property/area';
import type { SoftIconName } from '@/src/shared/illustrations';
import type { PropertyCardData } from './stackedCardTypes';

/**
 * How each stat is drawn on a card.
 *
 * The type table says *which* stats a listing shows; this says what each one
 * looks like. Split that way so adding a stat to a type is a one-word change
 * there rather than an edit to every card.
 */
export type StatChip = { value: React.ReactNode; label: string; icon: SoftIconName };

/** Only the fields a chip reads, so a card need not carry a whole Property. */
type StatSource = {
    beds?: number;
    baths?: number;
    livingRooms?: number;
    parkingType?: string;
    sqft?: number;
    parking?: number;
    offices?: number;
    // The area chip resolves the listing's total from these rather than
    // reading `sqft`, so a villa shows its plot and a flat its gross area
    // whatever figure happens to sit in the stored total.
    propertyType?: string;
    grossArea?: number;
    netArea?: number;
    landArea?: number;
    buildingArea?: number;
    openPlanArea?: number;
};

/**
 * Whether a listing has anything to say about a stat.
 *
 * A blank the seller never filled in is not "0" — printing it as one puts a
 * number on the card that nobody entered. Area is no longer an exception to
 * that: it used to print its zero deliberately, as a data problem worth
 * seeing, but the problem it was surfacing was that most of those listings
 * did state a size, in their own breakdown, which nothing here read. Now
 * `resolveDisplayArea` finds it, and a card with a zero left is a listing
 * that truly gives no size anywhere — which the buyer on the home page is
 * the wrong person to be told about.
 */
const hasStatValue = (property: StatSource, key: StatKey): boolean => {
    if (key === 'sqft') return resolveDisplayArea(property) !== null;

    const value = (property as unknown as Record<string, unknown>)[key];
    return value !== undefined && value !== null && value !== '' && value !== 0;
};

const STAT_CHIPS: Record<StatKey, (property: StatSource, t: TFunction) => StatChip> = {
    beds: (property, t) => ({ value: property.beds ?? 0, label: t('featured.bedsLabel'), icon: 'bed' }),
    baths: (property, t) => ({ value: property.baths ?? 0, label: t('featured.bathsLabel'), icon: 'bath' }),
    livingRooms: (property, t) => ({
        value: property.livingRooms ?? 0,
        label: t('featured.livingRoomsLabel', 'Living rooms'),
        icon: 'sofa',
    }),
    sqft: (property) => ({ value: resolveDisplayArea(property)?.value ?? 0, label: 'm²', icon: 'area' }),
    parking: (property, t) => ({
        value: property.parking ?? 0,
        label: t('featured.spacesLabel', 'Spaces'),
        icon: 'car',
    }),
    parkingType: (property, t) => ({
        // A word, not a count: the arrangement is translated, and a listing
        // without one simply shows a dash rather than a stray zero.
        value: property.parkingType
            ? t(`property:details.parkingTypes.${property.parkingType}`, property.parkingType)
            : '—',
        label: t('property:details.parkingType', 'Parking type'),
        icon: 'car',
    }),
    offices: (property, t) => ({
        value: property.offices ?? 0,
        label: t('featured.officesLabel', 'Offices'),
        icon: 'desktop',
    }),
    openPlanArea: (property, t) => ({
        value: property.openPlanArea ?? 0,
        label: t('featured.openPlanLabel', 'Open plan m²'),
        icon: 'area',
    }),
};

/** The chips a card shows: the stats its type leads with that it has a value for, then the built or expected year. */
export function cardStats(property: PropertyCardData, t: TFunction): StatChip[] {
    const construction = resolveConstruction(property);
    return [
        // Which stats a listing leads with is a property of
        // its type, not a run of exceptions: a garage shows
        // its spaces, a shop its offices and open-plan area,
        // and neither is described as "0 Beds · 0 Baths".
        // Only the stats this listing has a value for. Mapping
        // the type's whole list printed a zero for every field
        // the seller left blank — "Open plan 0" on a shop that
        // simply has none recorded.
        ...statsForType(property.propertyType)
            .filter((key) => hasStatValue(property, key))
            .map((key) => STAT_CHIPS[key](property, t)),
        // "Built 2028" on a building that does not exist yet is a
        // claim about a year that has not happened. The same pill
        // reads as a handover date instead, and shows no date at
        // all when the promised year is missing or already past.
        ...(construction.status === 'under-construction'
            ? (construction.expectedYear
                ? [{ value: construction.expectedYear, label: t('featured.completionLabel', 'Expected'), icon: 'crane' as const }]
                : [])
            : property.yearBuilt
                ? [{ value: property.yearBuilt, label: t('featured.builtLabel'), icon: 'calendar' as const }]
                : []),
    ];
}
