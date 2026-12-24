import { useEffect, useRef, useState } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useDialogs } from '@/src/app/store/dialogsStore';
import { BALKAN_LOCATIONS } from '@/src/shared/geo/balkanLocations';
import {
  EMPTY_AGENCY_FORM, formFromStored, toggleValue, withProfile, type AgencyFormData, type BusinessHours, type StoredAgencyAnswers,
} from '../../../domain/agencyCreateForm';

/**
 * The create-agency answers: restored from the draft, else the answers handed to
 * payment earlier, else the user's profile (once). Changing the country clears the city.
 */
export const useAgencyFormFields = (restored: AgencyFormData | undefined) => {
  const { state } = useAppContext();
  const [formData, setFormData] = useState<AgencyFormData>(restored ?? EMPTY_AGENCY_FORM);
  const prefillUserRef = useRef(restored === undefined);
  const pending = useDialogs((d) => d.pendingAgencyData) as StoredAgencyAnswers | null;
  const user = state.currentUser;

  // Fill the form from what is already known (props → state, as before the split).
  useEffect(() => {
    if (pending) {
      setFormData(formFromStored(pending));
    } else if (user && prefillUserRef.current) {
      prefillUserRef.current = false;
      setFormData(prev => withProfile(prev, user));
    }
  }, [pending, user]);

  const availableCities = BALKAN_LOCATIONS.find(c => c.name === formData.country)?.cities.map(city => city.name) ?? [];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => (name === 'country' ? { ...prev, country: value, city: '' } : { ...prev, [name]: value }));
  };
  const handleBusinessHoursChange = (day: string, value: string) =>
    setFormData(prev => ({ ...prev, businessHours: { ...prev.businessHours, [day as keyof BusinessHours]: value } }));
  const handleLanguageToggle = (language: string) =>
    setFormData(prev => ({ ...prev, languages: toggleValue(prev.languages, language) }));
  const handleSpecializationToggle = (spec: string) =>
    setFormData(prev => ({ ...prev, specializations: toggleValue(prev.specializations, spec) }));

  /** Back to an empty form with the profile filled in (the draft was discarded). */
  const resetToProfile = () => setFormData(user ? withProfile(EMPTY_AGENCY_FORM, user) : EMPTY_AGENCY_FORM);

  return {
    formData, setFormData, availableCities,
    handleInputChange, handleBusinessHoursChange, handleLanguageToggle, handleSpecializationToggle, resetToProfile,
  };
};
