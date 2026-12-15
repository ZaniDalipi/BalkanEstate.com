/**
 * The listing form's main fields — place, title, price, type, rooms and areas —
 * memoised so typing elsewhere in the form (the description, the photos) does
 * not re-render the map. The sections live in ./listingFields.
 */
import React, { memo } from 'react';
import { listingDataEqual } from './listingFields/listingDataEqual';
import type { ListingFormFieldsProps } from './listingFields/listingFieldsProps';
import PlaceFields from './listingFields/PlaceFields';
import TitleAndAddressFields from './listingFields/TitleAndAddressFields';
import PriceField from './listingFields/PriceField';
import PropertyTypeFields from './listingFields/PropertyTypeFields';
import LuxuryDailyRentalFields from './listingFields/LuxuryDailyRentalFields';
import RoomAndAreaFields from './listingFields/RoomAndAreaFields';
import { ExtraSpacesSection } from './listingFields/ExtraSpacesSection';

export { UNRENDERED_LISTING_FIELDS, listingDataEqual } from './listingFields/listingDataEqual';

const ListingFormFields: React.FC<ListingFormFieldsProps> = memo((props) => {
    const { listingData, setListingData, fieldErrors, handleInputChange } = props;
    return (
        <>
            <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-5 min-w-0">
                <PlaceFields {...props} />
                <TitleAndAddressFields listingData={listingData} fieldErrors={fieldErrors} handleInputChange={handleInputChange} />
                <PriceField
                    listingData={listingData}
                    setListingData={setListingData}
                    fieldErrors={fieldErrors}
                    handlePriceChange={props.handlePriceChange}
                    selectedCountry={props.selectedCountry}
                />
            </fieldset>

            <PropertyTypeFields listingData={listingData} setListingData={setListingData} fieldErrors={fieldErrors} handleInputChange={handleInputChange} />

            {/* Daily Rental Details — only for a Luxury Villa listed for rent */}
            {listingData.propertyType === 'luxury-villa' && listingData.listingType === 'rent' && (
                <LuxuryDailyRentalFields listingData={listingData} setListingData={setListingData} handleInputChange={handleInputChange} fieldErrors={fieldErrors} />
            )}

            {/* Property Details - hide some fields for land */}
            <RoomAndAreaFields listingData={listingData} setListingData={setListingData} fieldErrors={fieldErrors} />
            <ExtraSpacesSection listingData={listingData} setListingData={setListingData} fieldErrors={fieldErrors} />
        </>
    );
}, (prev, next) => (
    listingDataEqual(prev.listingData, next.listingData) &&
    // Without this the inline messages this component renders never appear:
    // a failed submit changes only `fieldErrors`, and the comparator would
    // report the props equal and skip the re-render.
    prev.fieldErrors === next.fieldErrors &&
    prev.selectedCountry === next.selectedCountry &&
    prev.selectedCity === next.selectedCity &&
    prev.availableCities === next.availableCities &&
    prev.getZoomLevel === next.getZoomLevel &&
    prev.cityData === next.cityData &&
    prev.handleCountryChange === next.handleCountryChange &&
    prev.handleCityChange === next.handleCityChange &&
    prev.handleInputChange === next.handleInputChange &&
    prev.handlePriceChange === next.handlePriceChange &&
    prev.handleMapLocationChange === next.handleMapLocationChange &&
    prev.handleMapAddressChange === next.handleMapAddressChange &&
    prev.listingId === next.listingId &&
    prev.setListingData === next.setListingData
));

export default ListingFormFields;
