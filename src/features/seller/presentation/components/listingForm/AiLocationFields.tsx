/** Country, city and (once both are set) the map pin, for the AI to describe the place. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { BALKAN_LOCATIONS } from '@/src/shared/geo/balkanLocations';
import MapLocationPicker from '../MapLocationPicker';
import { labelClasses, selectClasses } from '../form/listingFormStyles';
import { SelectChevron } from '../form/ListingFormControls';
import { LISTING_NS, type ListingFormState } from './listingFormState';

type Props = Pick<ListingFormState,
    'listingData' | 'selectedCountry' | 'selectedCity' | 'availableCities' | 'getZoomLevel' | 'cityData'
    | 'handleCountryChange' | 'handleCityChange' | 'handleMapLocationChange' | 'handleMapAddressChange'>;

const AiLocationFields: React.FC<Props> = ({
    listingData, selectedCountry, selectedCity, availableCities, getZoomLevel, cityData,
    handleCountryChange, handleCityChange, handleMapLocationChange, handleMapAddressChange,
}) => {
    const { t } = useTranslation(LISTING_NS);
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
            <div>
                <label htmlFor="ai-country" className={labelClasses}>{t('seller:createListing.location.country')}</label>
                <div className="relative">
                    <select
                        id="ai-country"
                        value={selectedCountry}
                        onChange={handleCountryChange}
                        className={selectClasses}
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
            </div>

            <div>
                <label htmlFor="ai-city" className={labelClasses}>{t('seller:createListing.location.city')}</label>
                <div className="relative">
                    <select
                        id="ai-city"
                        value={selectedCity}
                        onChange={handleCityChange}
                        className={selectClasses}
                        disabled={!selectedCountry}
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
            </div>

            {/* Show interactive map when city is selected */}
            {selectedCity && listingData.lat !== 0 && listingData.lng !== 0 && (
                <div className="md:col-span-2">
                    <p className="mb-2 text-xs text-gray-400">
                        <SoftIcon name="pin" className="inline-block w-4 h-4 mr-1 align-[-3px]" />
                        {t('seller:createListing.ai.locationHint', 'Adding location helps AI generate more accurate, location-specific descriptions')}
                    </p>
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
                </div>
            )}
        </div>
    );
};

export default AiLocationFields;
