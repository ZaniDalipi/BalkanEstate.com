import { useEffect, useState } from 'react';
import type { TFunction } from 'i18next';
import { searchLocation } from '@/src/infrastructure/geo/osmService';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { updateAgency } from '../../../data/agencyApi';
import { firstHitPosition, geocodeQuery } from '../../../domain/agencyGeocode';
import {
  editFormFromAgency, emptyEditForm, sanitizeEditForm, validateEditForm,
  type AgencyEditForm, type EditFormError,
} from '../../../domain/agencyEditForm';
import type { AgencyDetail } from '../../../domain/agencyTypes';
import type { AgencyPatch } from './useAgencyPageData';
import { useAgencyT } from './useAgencyT';

/** How long the city/country must stay unchanged before the map marker is looked up. */
const GEOCODE_DELAY_MS = 800;

const errorMessage = (t: TFunction, problem: EditFormError): string => {
  switch (problem.reason) {
    case 'nameRequired': return t('messages.nameRequired', 'Agency name is required');
    case 'nameTooShort': return t('agencies:ui.agencyDetailPage.agencyNameMustBeAt', 'Agency name must be at least 2 characters');
    case 'descriptionTooLong': return t('agencies:ui.agencyDetailPage.descriptionMustBeUnder5', 'Description must be under 5,000 characters');
    case 'invalidEmail': return t('agencies:ui.agencyDetailPage.pleaseEnterAValidEmail', 'Please enter a valid email address');
    case 'invalidPhone': return t('agencies:ui.agencyDetailPage.pleaseEnterAValidPhone', 'Please enter a valid phone number');
    case 'invalidUrl': {
      const field = problem.field === 'website' ? t('fields.website', 'Website') : problem.field;
      return t('messages.invalidUrl', 'Invalid URL for {{field}}. Please include https://', { field });
    }
  }
};

/**
 * The "Edit agency" dialog: the form, the marker following the typed city and
 * country, and saving. Saving shows the changes at once and closes the dialog;
 * if the server refuses, the agency goes back to how it was.
 */
export const useAgencyEditForm = (agency: AgencyDetail, patch: AgencyPatch) => {
  const t = useAgencyT();
  const { success, error } = useNotification();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState<AgencyEditForm>(emptyEditForm);

  const city = form.city?.trim();
  const country = form.country?.trim();
  const unchanged = city === (agency.city || '').trim() && country === (agency.country || '').trim();
  useEffect(() => {
    if (!isOpen || (!city && !country) || unchanged) return;
    const timer = setTimeout(async () => {
      const lookup = geocodeQuery(city, country);
      if (!lookup) return;
      try {
        const position = firstHitPosition(await searchLocation(lookup.query, lookup.countryCode));
        if (position) setForm(prev => ({ ...prev, ...position }));
      } catch {
        // The marker can still be placed on the map by hand.
      }
    }, GEOCODE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [city, country, isOpen, unchanged]);

  const open = () => {
    setForm(editFormFromAgency(agency));
    setIsOpen(true);
  };

  const save = async () => {
    const problem = validateEditForm(form);
    if (problem) {
      await error(t('messages.errorTitle', 'Error'), errorMessage(t, problem));
      return;
    }
    const sanitized = sanitizeEditForm(form);
    const previous = agency;
    patch(current => ({ ...current, ...sanitized }));
    setIsOpen(false);
    try {
      const result = await updateAgency(agency._id, { ...sanitized });
      patch(current => ({ ...current, ...result.agency }));
      await success(t('messages.agencyUpdatedTitle', 'Agency Updated'), t('messages.agencyUpdated'));
    } catch (err) {
      patch(() => previous);
      await error(t('messages.errorTitle', 'Error'), err instanceof Error ? err.message : t('messages.updateFailed', 'Failed to update agency'));
    }
  };

  return { isOpen, form, setForm, open, close: () => setIsOpen(false), save };
};
