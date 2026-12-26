import type { Agency } from '@/types';
import { externalHref } from '@/src/shared/utils/externalUrl';
import { validateEmailField, validateTextField, validateWebAddressField, type FieldCheck } from '@/src/shared/utils/validation';

export const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export const LINKS = ['website', 'facebookUrl', 'instagramUrl', 'linkedinUrl', 'twitterUrl'] as const;
const TEXTS = ['name', 'description', 'phone', 'email', 'address', 'city', 'country', 'zipCode', ...LINKS] as const;
/** Typed as one line, with commas between. */
export const LISTS = ['specialties', 'certifications', 'languages'] as const;

export type AgencyForm = Record<(typeof TEXTS)[number] | (typeof LISTS)[number], string> & {
  yearsInBusiness: string;
  lat: number;
  lng: number;
  businessHours: Record<(typeof DAYS)[number], string>;
};
export type AgencyField = Exclude<keyof AgencyForm, 'businessHours' | 'lat' | 'lng'>;

const fields = <K extends string, V>(names: readonly K[], value: (name: K) => V) => Object.fromEntries(names.map((name) => [name, value(name)])) as Record<K, V>;

export const agencyFormOf = (agency: Agency): AgencyForm => {
  const from = agency as unknown as Partial<Record<string, unknown>>;
  return {
    ...fields(TEXTS, (name) => (typeof from[name] === 'string' ? (from[name] as string) : '')),
    ...fields(LISTS, (name) => (Array.isArray(from[name]) ? (from[name] as string[]).join(', ') : '')),
    yearsInBusiness: from.yearsInBusiness ? String(from.yearsInBusiness) : '',
    lat: Number(from.lat) || 0,
    lng: Number(from.lng) || 0,
    businessHours: fields(DAYS, (day) => (from.businessHours as Record<string, string> | undefined)?.[day] ?? ''),
  };
};

/** What is wrong, in the order of the form. The phone number has its own check, by country. */
export const checkAgencyForm = (form: AgencyForm): [AgencyField, FieldCheck][] => {
  const checks: [AgencyField, FieldCheck][] = [
    ['name', validateTextField(form.name, { required: true, min: 2, max: 200 })],
    ['description', validateTextField(form.description, { max: 5000 })],
    ['email', validateEmailField(form.email, true)],
    ...LINKS.map((name): [AgencyField, FieldCheck] => [name, validateWebAddressField(form[name])]),
  ];
  return checks.filter(([, check]) => !check.isValid);
};

const listIn = (typed: string): string[] => typed.split(',').map((entry) => entry.trim()).filter(Boolean);

/** What is sent. A page typed without its https:// gets it. */
export const agencyInputOf = (form: AgencyForm): Partial<Agency> => ({
  ...fields(TEXTS, (name) => form[name].trim()),
  ...fields(LINKS, (name) => externalHref(form[name]) ?? ''),
  ...fields(LISTS, (name) => listIn(form[name])),
  yearsInBusiness: Number(form.yearsInBusiness) || 0,
  lat: form.lat,
  lng: form.lng,
  businessHours: fields(DAYS, (day) => form.businessHours[day].trim()),
} as unknown as Partial<Agency>);
