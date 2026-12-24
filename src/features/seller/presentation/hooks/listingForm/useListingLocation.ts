/**
 * Where the listing is: the country and city pickers and the map pin. A city
 * places the pin on its centre; a new country clears the pin.
 */
import { useCallback, useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { BALKAN_LOCATIONS, type CityData } from '@/src/shared/geo/balkanLocations';
import type { ListingData } from '../../../domain/listingForm';

const citiesOf = (countryName: string | undefined): CityData[] | null =>
    BALKAN_LOCATIONS.find(c => c.name === countryName)?.cities ?? null;

export const useListingLocation = (
    streetAddress: string,
    setListingData: Dispatch<SetStateAction<ListingData>>,
) => {
    const [selectedCountry, setSelectedCountry] = useState('');
    const [selectedCity, setSelectedCity] = useState('');
    const [availableCities, setAvailableCities] = useState<CityData[]>([]);

    /** Show a saved place: its country's cities load, the city stays as saved. */
    const restorePlace = useCallback((country: string, city: string) => {
        setSelectedCountry(country);
        setSelectedCity(city);
        const cities = citiesOf(country);
        if (cities) setAvailableCities(cities);
    }, []);

    const clearPlace = useCallback(() => {
        setSelectedCountry('');
        setSelectedCity('');
        setAvailableCities([]);
    }, []);

    const handleCountryChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
        const countryName = e.target.value;
        setSelectedCountry(countryName);
        setSelectedCity('');
        const cities = citiesOf(countryName);
        if (cities) {
            setAvailableCities(cities);
            setListingData(prev => ({ ...prev, lat: 0, lng: 0 }));
        } else {
            setAvailableCities([]);
        }
    }, [setListingData]);

    const handleCityChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
        const cityName = e.target.value;
        setSelectedCity(cityName);
        const city = availableCities.find(c => c.name === cityName);
        if (city) {
            setListingData(prev => ({
                ...prev,
                lat: city.lat,
                lng: city.lng,
                streetAddress: `${cityName}, ${selectedCountry}`,
            }));
        }
    }, [availableCities, selectedCountry, setListingData]);

    // Moderate zoom, closer once an address is set.
    const getZoomLevel = useMemo(() => (streetAddress.trim() ? 16 : 13), [streetAddress]);

    const cityData = useMemo(() => {
        if (!selectedCountry || !selectedCity) return null;
        return citiesOf(selectedCountry)?.find(c => c.name === selectedCity) || null;
    }, [selectedCountry, selectedCity]);

    const handleMapLocationChange = useCallback((lat: number, lng: number) => {
        setListingData(prev => ({ ...prev, lat, lng }));
    }, [setListingData]);

    const handleMapAddressChange = useCallback((searchedLocation: string) => {
        setListingData(prev => ({ ...prev, streetAddress: searchedLocation }));
    }, [setListingData]);

    return {
        selectedCountry, selectedCity, availableCities,
        restorePlace, clearPlace,
        handleCountryChange, handleCityChange, handleMapLocationChange, handleMapAddressChange,
        getZoomLevel, cityData,
    };
};
