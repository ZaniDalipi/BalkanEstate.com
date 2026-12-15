/**
 * The create-agency dialog's form (5 steps, with a map position): its shape,
 * prefill and step checks. Pure: the phone check, which needs the phone
 * input's country rules, stays with the dialog.
 */

export const DIALOG_STEP_COUNT = 5;

export const DIALOG_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

export const DIALOG_DEFAULT_HOURS: Record<string, string> = {
  monday: '9:00 AM - 6:00 PM',
  tuesday: '9:00 AM - 6:00 PM',
  wednesday: '9:00 AM - 6:00 PM',
  thursday: '9:00 AM - 6:00 PM',
  friday: '9:00 AM - 6:00 PM',
  saturday: '10:00 AM - 4:00 PM',
  sunday: 'Closed',
};

export interface DialogFormData {
  name: string;
  description: string;
  address: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  phone: string;
  email: string;
  website: string;
  licenseNumber: string;
  registrationNumber: string;
  yearsInBusiness: string;
  languages: string[];
  facebookUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  businessHours: Record<string, string>;
}

/** The form's text fields (all but the languages, hours and map position). */
export type DialogTextField = 'name' | 'description' | 'address' | 'city' | 'country' | 'phone' | 'email' | 'website'
  | 'licenseNumber' | 'registrationNumber' | 'yearsInBusiness' | 'facebookUrl' | 'instagramUrl' | 'linkedinUrl';

export const emptyDialogForm = (): DialogFormData => ({
  name: '', description: '', address: '', city: '', country: '', lat: 0, lng: 0,
  phone: '', email: '', website: '', licenseNumber: '', registrationNumber: '', yearsInBusiness: '',
  languages: [], facebookUrl: '', instagramUrl: '', linkedinUrl: '',
  businessHours: { ...DIALOG_DEFAULT_HOURS },
});

/** Answers kept from an earlier attempt (the session's pending agency). */
export interface StoredDialogAnswers {
  name?: string; description?: string; address?: string; city?: string; country?: string;
  lat?: number; lng?: number; phone?: string; email?: string; website?: string;
  licenseNumber?: string; registrationNumber?: string; yearsInBusiness?: number | string;
  languages?: string[]; facebookUrl?: string; instagramUrl?: string; linkedinUrl?: string;
  businessHours?: Record<string, string>;
}

export const dialogFormFromStored = (s: StoredDialogAnswers): DialogFormData => ({
  name: s.name || '',
  description: s.description || '',
  address: s.address || '',
  city: s.city || '',
  country: s.country || '',
  lat: s.lat ?? 0,
  lng: s.lng ?? 0,
  phone: s.phone || '',
  email: s.email || '',
  website: s.website || '',
  licenseNumber: s.licenseNumber || '',
  registrationNumber: s.registrationNumber || '',
  yearsInBusiness: s.yearsInBusiness?.toString() || '',
  languages: s.languages || [],
  facebookUrl: s.facebookUrl || '',
  instagramUrl: s.instagramUrl || '',
  linkedinUrl: s.linkedinUrl || '',
  businessHours: s.businessHours || { ...DIALOG_DEFAULT_HOURS },
});

export interface DialogProfile {
  email?: string; phone?: string; city?: string; country?: string; agencyName?: string; licenseNumber?: string;
}

/** Fills what is still empty from the profile (what was typed stays). */
export const dialogWithProfile = (form: DialogFormData, user: DialogProfile): DialogFormData => ({
  ...form,
  email: form.email || user.email || '',
  phone: form.phone || user.phone || '',
  city: form.city || user.city || '',
  country: form.country || user.country || '',
  name: form.name || user.agencyName || '',
  licenseNumber: form.licenseNumber || user.licenseNumber || '',
});

export type DialogStepError =
  | 'nameRequired' | 'countryRequired' | 'cityRequired' | 'emailRequired' | 'emailInvalid' | 'websiteInvalid';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WEB = /^https?:\/\/.+/;

/** The step's problems by field (none: may go on). The phone is checked by the dialog. */
export const dialogStepErrors = (step: number, form: DialogFormData): Partial<Record<DialogTextField, DialogStepError>> => {
  const errors: Partial<Record<DialogTextField, DialogStepError>> = {};
  if (step === 1 && !form.name.trim()) errors.name = 'nameRequired';
  if (step === 2) {
    if (!form.country) errors.country = 'countryRequired';
    if (!form.city) errors.city = 'cityRequired';
  }
  if (step === 3) {
    if (!form.email.trim()) errors.email = 'emailRequired';
    else if (!EMAIL.test(form.email.trim())) errors.email = 'emailInvalid';
    if (form.website && !WEB.test(form.website)) errors.website = 'websiteInvalid';
  }
  return errors;
};

/** Something worth asking about before closing was typed (or a logo chosen). */
export const dialogHasInput = (form: DialogFormData, hasLogo: boolean): boolean =>
  form.name.trim() !== '' || form.description.trim() !== '' || form.email.trim() !== ''
  || form.phone.trim() !== '' || form.city.trim() !== '' || hasLogo;

/** The create request's body: the answers, years as a number. */
export const dialogAnswersForCreate = (form: DialogFormData) => ({
  ...form,
  yearsInBusiness: form.yearsInBusiness ? parseInt(form.yearsInBusiness) : undefined,
});

/** The step's label key (as the translations name it: "Agency Info" → agencyInfo). */
export const dialogStepKey = (label: string): string =>
  label.toLowerCase().replace(/\s+(\w)/g, (_, c: string) => c.toUpperCase());
