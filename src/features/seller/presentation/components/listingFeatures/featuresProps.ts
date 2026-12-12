import type React from 'react';
import type { ListingData } from '@/src/features/seller/domain/listingForm';
import type { FieldErrors } from '@/src/features/seller/domain/listingValidation';

export interface ListingPropertyFeaturesProps {
    listingData: ListingData;
    setListingData: React.Dispatch<React.SetStateAction<ListingData>>;
    handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
    fieldErrors: FieldErrors;
}

export const FEATURES_NS = ['newListing', 'seller', 'common'] as const;

/** The ListingData fields the features step shows; nothing else re-renders it. */
const SHOWN_FIELDS = [
    'specialFeatures', 'materials', 'amenities', 'propertyType',
    'hasBalcony', 'hasGarden', 'hasElevator', 'hasSecurity', 'hasAirConditioning', 'hasPool', 'petsAllowed',
    'furnishing', 'heatingType', 'condition', 'viewType', 'energyRating', 'orientation',
] as const satisfies readonly (keyof ListingData)[];

/** Memo comparator: only the fields this step renders, plus the callbacks and errors. */
export function propertyFeaturesEqual(prev: ListingPropertyFeaturesProps, next: ListingPropertyFeaturesProps): boolean {
    return SHOWN_FIELDS.every(f => prev.listingData[f] === next.listingData[f])
        && prev.setListingData === next.setListingData
        && prev.handleInputChange === next.handleInputChange
        && prev.fieldErrors === next.fieldErrors;
}
