/**
 * The profile form: the user's own fields, and an agent's professional ones
 * (languages, specializations, years, office, service areas). How the form is
 * filled from the user, from the agent record and from a save's answer, and
 * what each save sends.
 */
import type { AccountUser, Gender } from './accountUser';

/** An agent's fields as the form edits them: specializations as typed text, years possibly blank. */
export interface AgentForm {
  languages: string[];
  specializations: string;
  serviceAreas: string[];
  yearsOfExperience: number | '';
  city: string;
  country: string;
  streetAddress: string;
  lat: number;
  lng: number;
}

/** The agent record's fields the form reads (the server's agent profile). */
export interface AgentRecord {
  languages?: string[];
  specializations?: string[];
  serviceAreas?: string[];
  yearsOfExperience?: number;
  lat?: number;
  lng?: number;
}

/** What `PUT /agents/profile` receives. */
export interface AgentProfilePayload {
  languages: string[];
  specializations: string[];
  serviceAreas: string[];
  yearsOfExperience: number;
  lat: number;
  lng: number;
}

/** What `updateUser` receives. */
export interface BasicProfilePayload {
  name: string;
  phone?: string;
  city: string;
  country: string;
  address: string;
  avatarUrl?: string;
  gender: Gender;
}

const DEFAULT_LANGUAGES = ['English'];

/** The form filled from the user; a pin already set stays when the user has none. */
export const agentFormFromUser = (user: AccountUser, prev?: AgentForm): AgentForm => ({
  languages: user.languages || DEFAULT_LANGUAGES,
  specializations: user.specializations?.join(', ') || '',
  serviceAreas: user.serviceAreas || [],
  yearsOfExperience: user.yearsOfExperience || 0,
  city: user.city || '',
  country: user.country || '',
  streetAddress: user.address || '',
  lat: user.lat ?? prev?.lat ?? 0,
  lng: user.lng ?? prev?.lng ?? 0,
});

/** The agent record's newer professional fields over the form; the address stays. */
export const agentFormWithRecord = (form: AgentForm, agent: AgentRecord): AgentForm => ({
  ...form,
  languages: agent.languages || DEFAULT_LANGUAGES,
  specializations: agent.specializations?.join(', ') || '',
  serviceAreas: agent.serviceAreas || [],
  yearsOfExperience: agent.yearsOfExperience || 0,
  lat: agent.lat ?? form.lat,
  lng: agent.lng ?? form.lng,
});

/** The user's copy of the agent record's fields, keeping what the record leaves out. */
export const userWithRecord = <U extends AccountUser>(user: U, agent: AgentRecord): U => ({
  ...user,
  languages: agent.languages || user.languages,
  specializations: agent.specializations || user.specializations,
  serviceAreas: agent.serviceAreas || user.serviceAreas,
  yearsOfExperience: agent.yearsOfExperience || user.yearsOfExperience,
  lat: agent.lat ?? user.lat,
  lng: agent.lng ?? user.lng,
});

/** The form after a save: the saved values, the typed street address kept. */
export const agentFormFromSaved = (form: AgentForm, user: AccountUser): AgentForm => ({
  ...agentFormFromUser(user, form),
  streetAddress: form.streetAddress,
});

/** "Luxury, Commercial ," → ['Luxury', 'Commercial']. */
export const parseSpecializations = (text: string): string[] =>
  text.split(',').map(s => s.trim()).filter(s => s.length > 0);

const yearsOf = (years: number | ''): number => (years === '' ? 0 : Number(years) || 0);

export const agentProfilePayload = (form: AgentForm, languages: string[] = form.languages): AgentProfilePayload => ({
  languages,
  specializations: parseSpecializations(form.specializations),
  serviceAreas: form.serviceAreas,
  yearsOfExperience: yearsOf(form.yearsOfExperience),
  lat: form.lat,
  lng: form.lng,
});

/** The user's own fields, taking the location from the agent part of the form (gender defaults to male). */
export const basicProfilePayload = (
  user: Pick<AccountUser, 'name' | 'phone' | 'avatarUrl' | 'gender'>, form: AgentForm, phone: string | undefined = user.phone,
): BasicProfilePayload => ({
  name: user.name,
  phone,
  city: form.city,
  country: form.country,
  address: form.streetAddress || '',
  avatarUrl: user.avatarUrl,
  gender: user.gender || 'male',
});

/** The user with what was sent to the agent profile, preferring what the server answered. */
export const userWithAgentReply = <U extends AccountUser>(user: U, sent: AgentProfilePayload, reply: AgentRecord | null): U => ({
  ...user,
  languages: reply?.languages || sent.languages,
  specializations: reply?.specializations || sent.specializations,
  serviceAreas: reply?.serviceAreas || sent.serviceAreas,
  yearsOfExperience: reply?.yearsOfExperience !== undefined ? reply.yearsOfExperience : sent.yearsOfExperience,
  lat: reply?.lat !== undefined ? reply.lat : sent.lat,
  lng: reply?.lng !== undefined ? reply.lng : sent.lng,
});

/** 0,0 means the pin was never set. */
export const hasOfficePin = (form: Pick<AgentForm, 'lat' | 'lng'>): boolean =>
  Number.isFinite(form.lat) && Number.isFinite(form.lng) && !(form.lat === 0 && form.lng === 0);

export const toggleLanguage = (languages: string[], language: string): string[] =>
  (languages.includes(language) ? languages.filter(l => l !== language) : [...languages, language]);

export const addServiceArea = (areas: string[], area: string): string[] => (areas.includes(area) ? areas : [...areas, area]);

export const removeServiceArea = (areas: string[], area: string): string[] => areas.filter(a => a !== area);
