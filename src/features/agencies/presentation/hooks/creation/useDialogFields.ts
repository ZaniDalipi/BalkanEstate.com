import { useEffect, useState } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useDialogs } from '@/src/app/store/dialogsStore';
import { BALKAN_LOCATIONS } from '@/src/shared/geo/balkanLocations';
import {
  dialogFormFromStored, dialogWithProfile, emptyDialogForm, type DialogFormData, type DialogTextField, type StoredDialogAnswers,
} from '../../../domain/agencyDialogForm';
import { toggleValue } from '../../../domain/agencyCreateForm';

/**
 * The dialog's answers and their field errors. On opening they are filled from
 * the pending agency (an earlier attempt), else what is empty from the profile.
 * Picking a city moves the map to it; changing the country clears the city.
 */
export const useDialogFields = (isOpen: boolean) => {
  const { state } = useAppContext();
  const [formData, setFormData] = useState<DialogFormData>(emptyDialogForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const pending = useDialogs((d) => d.pendingAgencyData) as StoredDialogAnswers | null;
  const user = state.currentUser;

  // Props → state when the dialog opens (as before the split).
  useEffect(() => {
    if (!isOpen) return;
    if (pending) setFormData(dialogFormFromStored(pending));
    else if (user) setFormData(prev => dialogWithProfile(prev, user));
  }, [isOpen, user, pending]);

  const availableCities = BALKAN_LOCATIONS.find(c => c.name === formData.country)?.cities ?? [];
  const selectedCityData = availableCities.find(c => c.name === formData.city) ?? null;

  const clearError = (field: string) => setFieldErrors(prev => ({ ...prev, [field]: '' }));

  const set = (field: DialogTextField, value: string) => {
    setFormData(prev => {
      if (field === 'country') return { ...prev, country: value, city: '', lat: 0, lng: 0 };
      if (field === 'city') {
        const city = BALKAN_LOCATIONS.find(c => c.name === prev.country)?.cities.find(c => c.name === value);
        return { ...prev, city: value, lat: city?.lat ?? 0, lng: city?.lng ?? 0 };
      }
      return { ...prev, [field]: value };
    });
    clearError(field);
  };
  const handleMapLocationChange = (lat: number, lng: number) => setFormData(prev => ({ ...prev, lat, lng }));
  const handleMapAddressChange = (address: string) => {
    setFormData(prev => ({ ...prev, address }));
    clearError('address');
  };
  const setHours = (day: string, value: string) =>
    setFormData(prev => ({ ...prev, businessHours: { ...prev.businessHours, [day]: value } }));
  const toggleLanguage = (language: string) =>
    setFormData(prev => ({ ...prev, languages: toggleValue(prev.languages, language) }));

  return {
    formData, fieldErrors, setFieldErrors, availableCities, selectedCityData,
    set, handleMapLocationChange, handleMapAddressChange, setHours, toggleLanguage,
  };
};
