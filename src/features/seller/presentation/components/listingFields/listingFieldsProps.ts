/** What every section of the main listing fields is given. */
import type React from 'react';
import type { CityData } from '@/src/shared/geo/balkanLocations';
import type { ListingData } from '../../../domain/listingForm';
import type { FieldErrors } from '../../../domain/listingValidation';

export type ChangeHandler = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;

export interface ListingFormFieldsProps {
    listingData: ListingData;
    setListingData: React.Dispatch<React.SetStateAction<ListingData>>;
    selectedCountry: string;
    selectedCity: string;
    availableCities: CityData[];
    handleCountryChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    handleCityChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    handleInputChange: ChangeHandler;
    handlePriceChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleMapLocationChange: (lat: number, lng: number) => void;
    handleMapAddressChange: (address: string) => void;
    getZoomLevel: number;
    cityData: CityData | null;
    fieldErrors: FieldErrors;
    /** Saved listing id (edit mode) — enables attaching to a nearby residence. */
    listingId?: string;
}

/** The listing, its setter and its errors: what most sections need. */
export type SectionProps = Pick<ListingFormFieldsProps, 'listingData' | 'setListingData' | 'fieldErrors'>;

export const LISTING_FIELDS_NS = ['newListing', 'seller', 'common', 'validation'] as const;
