import { useCallback, useState } from 'react';
import type { CreateBusinessListingData, ListingType, PaymentMethod, PriceRange } from '@/src/shared/types/businessListing.types';
import { BALKAN_LOCATIONS, type CityData } from '@/src/shared/geo/balkanLocations';
import {
  LIST_LIMITS, hasPin, toggledPaymentMethods, withUniqueItem, type ListingFormValues,
} from '../../domain/listingForm';

type ListField = 'services' | 'languages' | 'serviceAreas';
type TextChange = React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

const citiesOf = (countryName: string): CityData[] =>
  BALKAN_LOCATIONS.find(c => c.name === countryName)?.cities ?? [];

/**
 * The listing form's fields and how each one changes: text, lists, country
 * and city (which also place the map pin), hours, social links and phones.
 * `onEdit` runs after any change that should clear a shown error.
 */
export function useListingFields(start: ListingFormValues, onEdit: () => void) {
  const [listingType, setListingType] = useState<ListingType>(start.listingType);
  const [formData, setFormData] = useState<CreateBusinessListingData>(start.formData);
  const [contactPhone, setContactPhone] = useState(start.contactPhone);
  const [whatsappPhone, setWhatsappPhone] = useState(start.whatsappPhone);
  const [viberPhone, setViberPhone] = useState(start.viberPhone);
  const [lat, setLat] = useState(start.lat);
  const [lng, setLng] = useState(start.lng);
  const [showMap, setShowMap] = useState(hasPin(start.lat, start.lng));
  const [selectedCountry, setSelectedCountry] = useState(start.formData.country);
  const [selectedCity, setSelectedCity] = useState(start.formData.city);
  const [availableCities, setAvailableCities] = useState<CityData[]>(() => citiesOf(start.formData.country));

  /** Puts every field back to `values` ("Start over"). */
  const applyValues = useCallback((values: ListingFormValues) => {
    setListingType(values.listingType);
    setFormData(values.formData);
    setContactPhone(values.contactPhone);
    setWhatsappPhone(values.whatsappPhone);
    setViberPhone(values.viberPhone);
    setLat(values.lat);
    setLng(values.lng);
    setShowMap(hasPin(values.lat, values.lng));
    setSelectedCountry(values.formData.country);
    setSelectedCity(values.formData.city);
    setAvailableCities(citiesOf(values.formData.country));
  }, []);

  const handleChange = useCallback((e: TextChange) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    onEdit();
  }, [onEdit]);

  const setCategory = useCallback((category: CreateBusinessListingData['category']) => {
    setFormData(prev => ({ ...prev, category }));
    onEdit();
  }, [onEdit]);

  const handleCountryChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const countryName = e.target.value;
    setSelectedCountry(countryName);
    setSelectedCity('');
    setFormData(prev => ({ ...prev, country: countryName, city: '' }));
    onEdit();
    const country = BALKAN_LOCATIONS.find(c => c.name === countryName);
    if (country) {
      setAvailableCities(country.cities);
      setLat(0);
      setLng(0);
      setShowMap(false);
    } else {
      setAvailableCities([]);
    }
  }, [onEdit]);

  const handleCityChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const cityName = e.target.value;
    setSelectedCity(cityName);
    setFormData(prev => ({ ...prev, city: cityName }));
    onEdit();
    const city = availableCities.find(c => c.name === cityName);
    if (city) {
      setLat(city.lat);
      setLng(city.lng);
      setFormData(prev => ({ ...prev, city: cityName, address: `${cityName}, ${selectedCountry}` }));
      setShowMap(true);
    }
  }, [availableCities, selectedCountry, onEdit]);

  /** Adds `item` to a list; false when it was not added (blank, duplicate, or full). */
  const addToList = useCallback((field: ListField, item: string): boolean => {
    const next = withUniqueItem(formData[field], item, LIST_LIMITS[field]);
    if (!next) return false;
    setFormData(prev => ({ ...prev, [field]: next }));
    return true;
  }, [formData]);

  const removeFromList = useCallback((field: ListField, item: string) => {
    setFormData(prev => ({ ...prev, [field]: prev[field]?.filter(x => x !== item) || [] }));
  }, []);

  const togglePaymentMethod = useCallback((method: PaymentMethod) => {
    setFormData(prev => {
      const next = toggledPaymentMethods(prev.paymentMethods, method);
      return next ? { ...prev, paymentMethods: next } : prev;
    });
  }, []);

  const setPriceRange = useCallback((range: PriceRange) => {
    setFormData(prev => ({ ...prev, priceRange: prev.priceRange === range ? undefined : range }));
  }, []);

  const setYearEstablished = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, yearEstablished: value ? parseInt(value) : undefined }));
  }, []);

  const handleSocialChange = useCallback((field: string, value: string) => {
    setFormData(prev => ({ ...prev, socialMedia: { ...prev.socialMedia, [field]: value } }));
  }, []);

  const handleHoursChange = useCallback((day: string, value: string) => {
    setFormData(prev => ({ ...prev, businessHours: { ...prev.businessHours, [day]: value } }));
  }, []);

  const handleMapLocationChange = useCallback((newLat: number, newLng: number) => {
    setLat(newLat);
    setLng(newLng);
  }, []);

  const handleMapAddressChange = useCallback((address: string) => {
    setFormData(prev => ({ ...prev, address }));
  }, []);

  const values: ListingFormValues = { listingType, formData, contactPhone, whatsappPhone, viberPhone, lat, lng };

  return {
    values, formData, listingType, setListingType, applyValues,
    contactPhone, setContactPhone, whatsappPhone, setWhatsappPhone, viberPhone, setViberPhone,
    lat, lng, showMap, setShowMap, selectedCountry, selectedCity, availableCities,
    handleChange, setCategory, handleCountryChange, handleCityChange, addToList, removeFromList,
    togglePaymentMethod, setPriceRange, setYearEstablished, handleSocialChange, handleHoursChange,
    handleMapLocationChange, handleMapAddressChange,
  };
}

export type ListingFields = ReturnType<typeof useListingFields>;
