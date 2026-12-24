/** Country and city, then the map pin and nearby residences once both are set. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { BALKAN_LOCATIONS } from '@/src/shared/geo/balkanLocations';
import { ResidenceSuggestions } from '@/src/features/developments';
import MapLocationPicker from '../MapLocationPicker';
import { fieldAnchorId } from '../../../domain/listingValidation';
import { labelClasses, selectClasses, errorFieldClasses, errorLabelClasses } from '../form/listingFormStyles';
import { FieldError, RequiredMark, SelectChevron } from '../form/ListingFormControls';
import { LISTING_FIELDS_NS, type ListingFormFieldsProps } from './listingFieldsProps';

type Props = Pick<ListingFormFieldsProps,
    'listingData' | 'fieldErrors' | 'selectedCountry' | 'selectedCity' | 'availableCities' | 'getZoomLevel' | 'cityData' | 'listingId'
    | 'handleCountryChange' | 'handleCityChange' | 'handleMapLocationChange' | 'handleMapAddressChange'>;

const PlaceFields: React.FC<Props> = ({
    listingData, fieldErrors, selectedCountry, selectedCity, availableCities, getZoomLevel, cityData, listingId,
    handleCountryChange, handleCityChange, handleMapLocationChange, handleMapAddressChange,
}) => {
    const { t } = useTranslation(LISTING_FIELDS_NS);
    return (
        <>
            {/* Country Dropdown */}
            <div id={fieldAnchorId('country')}>
                <label htmlFor="country" className={`${labelClasses} ${fieldErrors.country ? errorLabelClasses : ''}`}>
                    {t('seller:createListing.location.country')}<RequiredMark />
                </label>
                <div className="relative">
                    <select
                        id="country"
                        value={selectedCountry}
                        onChange={handleCountryChange}
                        className={`${selectClasses} ${fieldErrors.country ? errorFieldClasses : ''}`}
                        required
                        aria-invalid={!!fieldErrors.country}
                    >
                        <option value="">{t('seller:createListing.location.selectCountry')}</option>
                        {BALKAN_LOCATIONS.map(country => (
                            <option key={country.code} value={country.name}>
                                {country.name}
                            </option>
                        ))}
                    </select>
                    <SelectChevron />
                </div>
                <FieldError message={fieldErrors.country} />
            </div>

            {/* City Dropdown */}
            <div id={fieldAnchorId('city')}>
                <label htmlFor="city" className={`${labelClasses} ${fieldErrors.city ? errorLabelClasses : ''}`}>
                    {t('seller:createListing.location.city')}<RequiredMark />
                </label>
                <div className="relative">
                    <select
                        id="city"
                        value={selectedCity}
                        onChange={handleCityChange}
                        className={`${selectClasses} ${fieldErrors.city ? errorFieldClasses : ''}`}
                        required
                        disabled={!selectedCountry}
                        aria-invalid={!!fieldErrors.city}
                    >
                        <option value="">{t('seller:createListing.location.selectCity')}</option>
                        {availableCities.map(city => (
                            <option key={city.name} value={city.name}>
                                {city.name}
                            </option>
                        ))}
                    </select>
                    <SelectChevron />
                </div>
                <FieldError message={fieldErrors.city} />
            </div>

            {/* Show interactive map when city is selected */}
            {selectedCity && listingData.lat !== 0 && listingData.lng !== 0 && (
                <div className="md:col-span-2">
                    <MapLocationPicker
                        lat={listingData.lat}
                        lng={listingData.lng}
                        address={listingData.streetAddress || `${selectedCity}, ${selectedCountry}`}
                        zoom={getZoomLevel}
                        country={selectedCountry}
                        city={selectedCity}
                        cityLat={cityData?.lat}
                        cityLng={cityData?.lng}
                        onLocationChange={handleMapLocationChange}
                        onAddressChange={handleMapAddressChange}
                    />
                    <div className="mt-3">
                        <ResidenceSuggestions
                            lat={listingData.lat}
                            lng={listingData.lng}
                            country={selectedCountry}
                            city={selectedCity}
                            listingId={listingId}
                            enabled={!!selectedCity}
                        />
                    </div>
                </div>
            )}
        </>
    );
};

export default PlaceFields;
