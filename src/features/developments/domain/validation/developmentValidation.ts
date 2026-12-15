/**
 * Client-side validation for development forms.
 *
 * Follows the project's validation convention (a result object), but returns an
 * i18n KEY rather than a hardcoded English string so the component translates
 * it — no English leaks into the UI layer (see CLAUDE.md → i18n, validation).
 * Validate at the form-submit boundary only.
 */
import { DEVELOPMENT_CATEGORIES, type CreateDevelopmentPayload } from '../types';
import { isWebUrl, toWebUrl } from '../webAddress';

export interface FieldResult {
  isValid: boolean;
  /** Translation key under the `developments` namespace, e.g. `validation.nameRequired`. */
  errorKey?: string;
}

const NAME_MAX = 200;

export const validateDevelopmentName = (value: string): FieldResult => {
  const v = (value ?? '').trim();
  if (!v) return { isValid: false, errorKey: 'validation.nameRequired' };
  if (v.length > NAME_MAX) return { isValid: false, errorKey: 'validation.nameTooLong' };
  return { isValid: true };
};

export const validateCountry = (value: string): FieldResult =>
  (value ?? '').trim()
    ? { isValid: true }
    : { isValid: false, errorKey: 'validation.countryRequired' };

export const validateCity = (value: string): FieldResult =>
  (value ?? '').trim()
    ? { isValid: true }
    : { isValid: false, errorKey: 'validation.cityRequired' };

export const validateCategory = (value: string): FieldResult =>
  (DEVELOPMENT_CATEGORIES as readonly string[]).includes(value)
    ? { isValid: true }
    : { isValid: false, errorKey: 'validation.categoryRequired' };

/** Field-keyed errors for the create form; empty object means valid. */
export type CreateDevelopmentErrors = Partial<
  Record<'name' | 'country' | 'city' | 'category' | 'website', string>
>;

/**
 * Validate the whole create payload. Returns a map of field → error key for
 * every invalid field, so the form can render all errors at once.
 */
export const validateCreateDevelopment = (
  payload: Partial<CreateDevelopmentPayload>
): CreateDevelopmentErrors => {
  const errors: CreateDevelopmentErrors = {};
  const name = validateDevelopmentName(payload.name ?? '');
  if (!name.isValid) errors.name = name.errorKey;
  const country = validateCountry(payload.country ?? '');
  if (!country.isValid) errors.country = country.errorKey;
  const website = validateWebsite(payload.website ?? '');
  if (!website.isValid) errors.website = website.errorKey;
  const city = validateCity(payload.city ?? '');
  if (!city.isValid) errors.city = city.errorKey;
  const category = validateCategory(payload.category ?? '');
  if (!category.isValid) errors.category = category.errorKey;
  return errors;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A website typed with or without https:// (it is added on save): a real https site, or empty. */
export const validateWebsite = (value: string): FieldResult => {
  const href = toWebUrl(value);
  if (!href) return { isValid: true };
  return isWebUrl(href) ? { isValid: true } : { isValid: false, errorKey: 'validation.websiteInvalid' };
};

/**
 * A 360° tour link is opened in a new tab: only a plain http(s) address on a real
 * web site, no user name or password in it, at most 2000 characters. Same rule
 * as the server (services/developments/unitTour). Empty is allowed.
 */
export const isUsableTourUrl = (value: string): boolean => {
  const v = (value ?? '').trim();
  if (!v) return true;
  if (v.length > 2000) return false;
  try {
    const url = new URL(v);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password && url.hostname.includes('.');
  } catch {
    return false;
  }
};

export const validateEmail = (value: string): FieldResult =>
  !(value ?? '').trim() || EMAIL_PATTERN.test(value.trim()) ? { isValid: true } : { isValid: false, errorKey: 'validation.emailInvalid' };

/** Empty is allowed (no coordinates); otherwise a number within ±max. */
export const validateCoordinate = (value: string, max: 90 | 180): FieldResult => {
  const v = (value ?? '').trim();
  if (!v) return { isValid: true };
  const n = Number(v);
  return Number.isFinite(n) && Math.abs(n) <= max ? { isValid: true } : { isValid: false, errorKey: max === 90 ? 'validation.latInvalid' : 'validation.lngInvalid' };
};

export const MIN_YEAR_BUILT = 1800;

/** Empty is allowed; otherwise a whole year from 1800 up to this year. */
export const validateYearBuilt = (value: string): FieldResult => {
  const v = (value ?? '').trim();
  if (!v) return { isValid: true };
  const year = Number(v);
  return Number.isInteger(year) && year >= MIN_YEAR_BUILT && year <= new Date().getFullYear()
    ? { isValid: true }
    : { isValid: false, errorKey: 'validation.yearBuiltInvalid' };
};

/**
 * The app's phone rule (empty is allowed; otherwise 6–12 digits after the dial
 * code). The caller supplies it: it needs the country-code list, which lives
 * with the phone input and is not pure code.
 */
export type PhoneCheck = (value: string) => boolean;

export const validatePhone = (value: string, isValidPhone: PhoneCheck): FieldResult =>
  isValidPhone(value ?? '') ? { isValid: true } : { isValid: false, errorKey: 'validation.phoneInvalid' };

/** The residence details form, as typed by the user (all text). */
export interface DetailsFormValues {
  name: string;
  country: string;
  city: string;
  category: string;
  website: string;
  contactEmail: string;
  lat: string;
  lng: string;
  yearBuilt: string;
  contactPhone: string;
}

export type DetailsErrors = Partial<Record<keyof DetailsFormValues, string>>;

/** Validate the edit-details form; empty object means valid. */
export const checkDevelopmentDetails = (v: DetailsFormValues, isValidPhone: PhoneCheck): DetailsErrors => {
  const errors: DetailsErrors = { ...validateCreateDevelopment({ name: v.name, country: v.country, city: v.city, category: v.category as never }) };
  const checks: [keyof DetailsFormValues, FieldResult][] = [
    ['website', validateWebsite(v.website)],
    ['contactEmail', validateEmail(v.contactEmail)],
    ['lat', validateCoordinate(v.lat, 90)],
    ['lng', validateCoordinate(v.lng, 180)],
    ['yearBuilt', validateYearBuilt(v.yearBuilt)],
    ['contactPhone', validatePhone(v.contactPhone, isValidPhone)],
  ];
  for (const [key, result] of checks) if (!result.isValid) errors[key] = result.errorKey;
  return errors;
};
