/** The state and handlers the listing screen's sections take from `useListingForm`. */
import type React from 'react';
import type { useListingForm } from '../../hooks/useListingForm';
import type { ListingData } from '../../../domain/listingForm';

export type ListingFormState = ReturnType<typeof useListingForm>;

export type SetListingData = React.Dispatch<React.SetStateAction<ListingData>>;

/** A setter for one field of the listing, as the inputs below call it. */
export const fieldSetter = (setListingData: SetListingData) =>
    <K extends keyof ListingData>(key: K, value: ListingData[K]) =>
        setListingData(prev => ({ ...prev, [key]: value }));

/** The translation namespaces the listing screen reads; every key names its own. */
export const LISTING_NS = ['newListing', 'seller', 'rental', 'common', 'validation'] as const;
