import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Agency } from '@/types';
import { searchLocation } from '@/services/osmService';
import { useFieldCheckText } from '@/src/shared/components/forms/useFieldCheckText';
import { validateFullPhone } from '@/src/shared/components/ui/PhoneInput';
import { agencyFormOf, agencyInputOf, checkAgencyForm, type AgencyField, type AgencyForm } from '../utils/agencyForm';
import { useUpdateAgency } from './useAgencyMutations';

const COUNTRY_CODES: Record<string, string> = {
  Serbia: 'RS', Kosovo: 'XK', Albania: 'AL', 'North Macedonia': 'MK', 'Bosnia and Herzegovina': 'BA', Montenegro: 'ME', Croatia: 'HR', Slovenia: 'SI', Bulgaria: 'BG', Romania: 'RO', Greece: 'GR',
};
const TYPING_PAUSE_MS = 800;

/** Editing an agency: what was typed, what is wrong with it, and saving it. */
export function useAgencyForm(agency: Agency, onSaved: (changed: Partial<Agency>) => void) {
  const { t } = useTranslation(['agencyDetails', 'auth']);
  const checkText = useFieldCheckText();
  const { updateAgency, isLoading: saving } = useUpdateAgency();
  const [form, setForm] = useState<AgencyForm>(() => agencyFormOf(agency));
  const [errors, setErrors] = useState<Partial<Record<AgencyField, string>>>({});
  const [problem, setProblem] = useState<string>();
  const start = useRef(form);

  const change = useCallback((next: Partial<AgencyForm>) => {
    setForm((form) => ({ ...form, ...next }));
    setErrors((errors) => ({ ...errors, ...Object.fromEntries(Object.keys(next).map((field) => [field, undefined])) }));
    setProblem(undefined);
  }, []);

  // The pin follows a new city or country. Where that finds nothing, it can still be placed by hand.
  const { city, country } = form;
  useEffect(() => {
    const place = [city.trim(), country.trim()].filter(Boolean).join(', ');
    if (place.length < 3 || (city === start.current.city && country === start.current.country)) return undefined;
    let current = true;
    const timer = window.setTimeout(() => {
      searchLocation(place, COUNTRY_CODES[country.trim()]).then(([best]) => {
        if (current && best) setForm((form) => ({ ...form, lat: parseFloat(best.lat), lng: parseFloat(best.lon) }));
      }, () => undefined);
    }, TYPING_PAUSE_MS);
    return () => { current = false; window.clearTimeout(timer); };
  }, [city, country]);

  const save = async (): Promise<void> => {
    const wrong = Object.fromEntries(checkAgencyForm(form).map(([field, check]) => [field, checkText(check)]));
    // A number saved before the rules for each country existed may stay as it is
    const phone = form.phone !== start.current.phone || !form.phone ? validateFullPhone(form.phone, true, t) : null;
    if (phone) wrong.phone = phone;
    setErrors(wrong);
    if (Object.keys(wrong).length > 0) {
      setProblem(t('agencyDetails:editModal.checkFields', 'Something is missing or not right yet. See the marked fields.'));
      return;
    }
    setProblem(undefined);
    const input = agencyInputOf(form);
    try {
      const { agency: saved } = await updateAgency({ agencyId: String(agency._id), agencyData: input }) as { agency?: Partial<Agency> };
      start.current = form;
      onSaved({ ...input, ...saved });
    } catch (error) {
      const { statusCode, details } = error as { statusCode?: number; details?: { field?: AgencyField } };
      if (details?.field && details.field in form) setErrors({ [details.field]: t('agencyDetails:editModal.fieldRefused', 'Check this field') });
      setProblem(statusCode === 409
        ? t('agencyDetails:editModal.nameTaken', 'Another agency already has this name.')
        : t('agencyDetails:editModal.saveFailed', 'The changes were not saved. Check your connection and try again; what you typed is still here.'));
    }
  };

  return { form, change, errors, problem, saving, save };
}
