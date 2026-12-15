import type { AgencyDetail } from './agencyTypes';

export const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type Weekday = typeof WEEKDAYS[number];

/** The agency page's "Edit agency" form. */
export interface AgencyEditForm {
  name: string;
  description: string;
  website: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  country: string;
  zipCode: string;
  lat: number;
  lng: number;
  facebookUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  twitterUrl: string;
  yearsInBusiness: number;
  specialties: string[];
  specializations: string[];
  serviceAreas: string[];
  certifications: string[];
  languages: string[];
  businessHours: Record<Weekday, string>;
}

export const DESCRIPTION_MAX = 5000;
/** From here the counter turns amber. */
export const DESCRIPTION_WARN = 4800;

const noHours = (): Record<Weekday, string> =>
  Object.fromEntries(WEEKDAYS.map(day => [day, ''])) as Record<Weekday, string>;

export const emptyEditForm = (): AgencyEditForm => ({
  name: '', description: '', website: '', phone: '', email: '', address: '', city: '', country: '', zipCode: '',
  lat: 0, lng: 0, facebookUrl: '', instagramUrl: '', linkedinUrl: '', twitterUrl: '', yearsInBusiness: 0,
  specialties: [], specializations: [], serviceAreas: [], certifications: [], languages: [],
  businessHours: noHours(),
});

/** The form filled from the agency as it is now. */
export const editFormFromAgency = (agency: AgencyDetail): AgencyEditForm => ({
  name: agency.name,
  description: agency.description || '',
  website: agency.website || '',
  phone: agency.phone || '',
  email: agency.email || '',
  address: agency.address || '',
  city: agency.city || '',
  country: agency.country || '',
  zipCode: agency.zipCode || '',
  lat: agency.lat || 0,
  lng: agency.lng || 0,
  facebookUrl: agency.facebookUrl || '',
  instagramUrl: agency.instagramUrl || '',
  linkedinUrl: agency.linkedinUrl || '',
  twitterUrl: agency.twitterUrl || '',
  yearsInBusiness: agency.yearsInBusiness || 0,
  specialties: agency.specialties || [],
  specializations: agency.specializations || [],
  serviceAreas: agency.serviceAreas || [],
  certifications: agency.certifications || [],
  languages: agency.languages || [],
  businessHours: Object.fromEntries(WEEKDAYS.map(day => [day, agency.businessHours?.[day] || ''])) as Record<Weekday, string>,
});

/** A comma-separated field typed into the form, as a list (empty entries kept until saving). */
export const splitList = (value: string): string[] => value.split(',').map(s => s.trim());

/** Why the form can't be saved, as a translation key (and the URL field it is about). */
export type EditFormError =
  | { reason: 'nameRequired' | 'nameTooShort' | 'descriptionTooLong' | 'invalidEmail' | 'invalidPhone' }
  | { reason: 'invalidUrl'; field: 'website' | 'Facebook' | 'Instagram' | 'LinkedIn' | 'Twitter' };

const isUrl = (value: string) => {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

/** The first problem with the form, in the order the page always checked them; null when it can be saved. */
export const validateEditForm = (form: AgencyEditForm): EditFormError | null => {
  if (!form.name || !form.name.trim()) return { reason: 'nameRequired' };
  if (form.name.trim().length < 2) return { reason: 'nameTooShort' };
  if (form.description && form.description.length > DESCRIPTION_MAX) return { reason: 'descriptionTooLong' };
  if (form.email && form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    return { reason: 'invalidEmail' };
  }
  if (form.phone && form.phone.trim()) {
    const digits = form.phone.replace(/[\s\-().]/g, '');
    if (digits.length < 6 || !/^\+?\d+$/.test(digits)) return { reason: 'invalidPhone' };
  }
  const urls = [
    { field: 'website', value: form.website },
    { field: 'Facebook', value: form.facebookUrl },
    { field: 'Instagram', value: form.instagramUrl },
    { field: 'LinkedIn', value: form.linkedinUrl },
    { field: 'Twitter', value: form.twitterUrl },
  ] as const;
  const bad = urls.find(({ value }) => value && value.trim() && !isUrl(value));
  return bad ? { reason: 'invalidUrl', field: bad.field } : null;
};

/** What is sent: text trimmed, empty list entries dropped. */
export const sanitizeEditForm = (form: AgencyEditForm): AgencyEditForm => {
  const list = (values: string[]) => values.filter(s => s.trim());
  return {
    ...form,
    name: form.name.trim(),
    description: (form.description || '').trim(),
    website: (form.website || '').trim(),
    phone: (form.phone || '').trim(),
    email: (form.email || '').trim(),
    address: (form.address || '').trim(),
    city: (form.city || '').trim(),
    country: (form.country || '').trim(),
    specialties: list(form.specialties),
    specializations: list(form.specializations),
    serviceAreas: list(form.serviceAreas),
    certifications: list(form.certifications),
    languages: list(form.languages),
  };
};
