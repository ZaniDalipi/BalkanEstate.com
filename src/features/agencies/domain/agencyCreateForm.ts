/**
 * The create-agency page's form: its fields, what it starts from, the check on
 * each of its 4 steps, and what is handed to payment.
 */

export const CREATE_AGENCY_STEPS = 4;

export interface BusinessHours {
  monday: string;
  tuesday: string;
  wednesday: string;
  thursday: string;
  friday: string;
  saturday: string;
  sunday: string;
}

export interface AgencyFormData {
  name: string;
  description: string;
  type: string;
  address: string;
  zipCode: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  website: string;
  licenseNumber: string;
  registrationNumber: string;
  yearsInBusiness: string;
  languages: string[];
  specializations: string[];
  /** Comma-separated while typing; a list once handed on. */
  serviceAreas: string;
  facebookUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  businessHours: BusinessHours;
}

export const DEFAULT_BUSINESS_HOURS: BusinessHours = {
  monday: '9:00 AM - 6:00 PM',
  tuesday: '9:00 AM - 6:00 PM',
  wednesday: '9:00 AM - 6:00 PM',
  thursday: '9:00 AM - 6:00 PM',
  friday: '9:00 AM - 6:00 PM',
  saturday: '10:00 AM - 4:00 PM',
  sunday: 'Closed',
};

export const EMPTY_AGENCY_FORM: AgencyFormData = {
  name: '', description: '', type: 'standard', address: '', zipCode: '', city: '', country: '',
  phone: '', email: '', website: '', licenseNumber: '', registrationNumber: '', yearsInBusiness: '',
  languages: [], specializations: [], serviceAreas: '', facebookUrl: '', instagramUrl: '', linkedinUrl: '',
  businessHours: DEFAULT_BUSINESS_HOURS,
};

/** The answers handed to payment earlier (the user came back to the form). */
export interface StoredAgencyAnswers {
  name?: string; description?: string; type?: string; address?: string; zipCode?: string; city?: string; country?: string;
  phone?: string; email?: string; website?: string; licenseNumber?: string; registrationNumber?: string;
  yearsInBusiness?: number | string; languages?: string[]; specializations?: string[]; serviceAreas?: string[] | string;
  facebookUrl?: string; instagramUrl?: string; linkedinUrl?: string; businessHours?: BusinessHours;
}

export const formFromStored = (p: StoredAgencyAnswers): AgencyFormData => ({
  name: p.name || '',
  description: p.description || '',
  type: p.type || 'standard',
  address: p.address || '',
  zipCode: p.zipCode || '',
  city: p.city || '',
  country: p.country || '',
  phone: p.phone || '',
  email: p.email || '',
  website: p.website || '',
  licenseNumber: p.licenseNumber || '',
  registrationNumber: p.registrationNumber || '',
  yearsInBusiness: p.yearsInBusiness?.toString() || '',
  languages: p.languages || [],
  specializations: p.specializations || [],
  serviceAreas: Array.isArray(p.serviceAreas) ? p.serviceAreas.join(', ') : p.serviceAreas || '',
  facebookUrl: p.facebookUrl || '',
  instagramUrl: p.instagramUrl || '',
  linkedinUrl: p.linkedinUrl || '',
  businessHours: p.businessHours || DEFAULT_BUSINESS_HOURS,
});

export interface ProfileForAgency {
  email?: string; phone?: string; city?: string; country?: string; agencyName?: string; licenseNumber?: string;
}

/** The form with what the user's profile already says (their agency name as its name). */
export const withProfile = (form: AgencyFormData, user: ProfileForAgency): AgencyFormData => ({
  ...form,
  email: user.email || '',
  phone: user.phone || '',
  city: user.city || '',
  country: user.country || '',
  name: user.agencyName || '',
  licenseNumber: user.licenseNumber || '',
});

export type CreateStepError = 'nameRequired' | 'locationRequired' | 'emailRequired';

/** What stops the step from going on (name; city and country; e-mail), or null. */
export const createStepError = (step: number, form: AgencyFormData): CreateStepError | null => {
  if (step === 1 && !form.name.trim()) return 'nameRequired';
  if (step === 2 && (!form.city.trim() || !form.country.trim())) return 'locationRequired';
  if (step === 3 && !form.email.trim()) return 'emailRequired';
  return null;
};

/** Something worth keeping was typed (or a logo chosen). */
export const hasMeaningfulInput = (form: AgencyFormData, hasLogo: boolean): boolean =>
  form.name.trim() !== '' || form.description.trim() !== '' || form.address.trim() !== '' || form.city.trim() !== '' || hasLogo;

/** What is handed to payment: years as a number, the areas as a list (the logo only flagged). */
export const answersForPayment = (form: AgencyFormData, hasLogo: boolean) => ({
  ...form,
  yearsInBusiness: form.yearsInBusiness ? parseInt(form.yearsInBusiness) : undefined,
  serviceAreas: form.serviceAreas ? form.serviceAreas.split(',').map(s => s.trim()).filter(Boolean) : [],
  _hasLogoFile: hasLogo,
});

/** Adds or removes a value from a multiple choice. */
export const toggleValue = (values: readonly string[], value: string): string[] =>
  values.includes(value) ? values.filter(v => v !== value) : [...values, value];
