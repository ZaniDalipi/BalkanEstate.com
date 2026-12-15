/** The agent profile's rules: who owns it, its numbers, the edit form, the messages it sends. */
import type { Agent, Property } from '@/src/shared/types';

export interface AgentStats {
  totalSales: number;
  recentSales: number;
  avgPrice: number;
  teamMembers: number;
  rating: number;
  reviews: number;
  yearsExperience: number;
  minPrice: number;
  maxPrice: number;
}

export interface MarketInsights {
  avgPrice: number;
  avgDaysToSell: number;
  totalSold: number;
  totalActive: number;
  totalRented: number;
  priceRange: { min: number; max: number } | null;
  hasRealSalesData: boolean;
}

export interface EditFormData {
  bio: string;
  specializations: string[];
  yearsOfExperience: number;
  languages: string[];
  serviceAreas: string[];
  websiteUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  officeAddress: string;
  officePhone: string;
}

export type EditListField = 'specializations' | 'languages' | 'serviceAreas';

export interface AppraisalFormData {
  address: string;
  propertyType: string;
  notes: string;
}

export interface ConsultationFormData {
  date: string;
  time: string;
  topic: string;
  notes: string;
}

export const EMPTY_APPRAISAL: AppraisalFormData = { address: '', propertyType: '', notes: '' };
export const EMPTY_CONSULTATION: ConsultationFormData = { date: '', time: '', topic: '', notes: '' };
export const DEFAULT_HEADER_GRADIENT = 'bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-900';

/** The agency's name, or false for an independent agent. */
export const agencyNameOf = (agent: Pick<Agent, 'agencyName'>): string | false =>
  (agent.agencyName && agent.agencyName !== 'Independent Agent' ? agent.agencyName : false);

/** A map position worth showing: set, not (0, 0), and within the Balkans (lat 35–47, lng 13–31). */
export const hasValidBalkanCoordinates = (lat: number | null | undefined, lng: number | null | undefined): boolean => {
  if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) return false;
  if (lat === 0 && lng === 0) return false;
  return lat >= 35 && lat <= 47 && lng >= 13 && lng <= 31;
};

interface Viewer { id?: string; _id?: string }

/** The viewer is this agent (by either of their ids, against the agent's user or agent id). */
export const isProfileOwner = (viewer: Viewer | null | undefined, agent: Pick<Agent, 'id' | 'userId'>): boolean =>
  !!viewer && [viewer.id, viewer._id].some(v => String(v) === String(agent.userId) || String(v) === String(agent.id));

/** Who a conversation with the agent goes to: their user, else the agent id, else the agent record. */
export const agentSellerId = (agent: Pick<Agent, 'userId' | 'agentId' | 'id'>): string =>
  String(agent.userId || agent.agentId || agent.id || '');

/** The agent's listings: those loaded for them first, then any others already on the page. */
export const mergeAgentProperties = (fetched: Property[], onPage: Property[], agent: Pick<Agent, 'id' | 'userId'>): Property[] => {
  const ownerIds = [agent.userId || agent.id, agent.userId, agent.id].map(String);
  const byId = new Map<string, Property>();
  fetched.forEach(p => byId.set(p.id, p));
  onPage
    .filter(p => ownerIds.includes(String(p.sellerId)))
    .forEach(p => { if (!byId.has(p.id)) byId.set(p.id, p); });
  return Array.from(byId.values());
};

/** The header's numbers (with the placeholders the profile has always shown when unknown). */
type StatFields = 'propertiesSold' | 'recentsales' | 'averageprice' | 'teamSize' | 'rating' | 'totalReviews' | 'testimonials' | 'yearsOfExperience' | 'minPrice' | 'maxPrice';

export const agentStats = (agent: Pick<Agent, StatFields>, isAgencyAgent: string | false): AgentStats => ({
  totalSales: agent.propertiesSold || 0,
  recentSales: Array.isArray(agent.recentsales)
    ? agent.recentsales.length
    : (agent.recentsales || Math.floor((agent.propertiesSold || 0) * 0.3)),
  avgPrice: agent.averageprice || 0,
  teamMembers: agent.teamSize || (isAgencyAgent ? 11 : 1),
  rating: agent.rating || 0,
  reviews: agent.totalReviews || (agent.testimonials?.length || 0),
  yearsExperience: agent.yearsOfExperience || 0,
  minPrice: agent.minPrice || 44000,
  maxPrice: agent.maxPrice || 3800000,
});

const DAY_MS = 1000 * 60 * 60 * 24;
const timeOf = (value: number | string) => (typeof value === 'number' ? value : new Date(value).getTime());

/** Prices, price range and time to sell from the agent's real listings (the profile's figures as fallback). */
export const marketInsightsOf = (properties: Property[], agent: Pick<Agent, 'averageprice' | 'propertiesSold'>): MarketInsights => {
  const sold = properties.filter(p => p.status === 'sold');
  const prices = properties.filter(p => p.price > 0).map(p => p.price);
  const soldWithDates = sold.filter(p => p.createdAt && p.soldAt);
  const avgDaysToSell = soldWithDates.length > 0
    ? Math.round(soldWithDates.reduce((sum, p) =>
      sum + Math.max(1, Math.round((timeOf(p.soldAt as number | string) - timeOf(p.createdAt as number | string)) / DAY_MS)), 0) / soldWithDates.length)
    : 0;
  return {
    avgPrice: prices.length > 0 ? Math.round(prices.reduce((sum, p) => sum + p, 0) / prices.length) : (agent.averageprice || 0),
    avgDaysToSell,
    totalSold: sold.length || (agent.propertiesSold || 0),
    totalActive: properties.filter(p => p.status === 'active').length,
    totalRented: properties.filter(p => p.status === 'rented').length,
    priceRange: prices.length > 0 ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
    hasRealSalesData: soldWithDates.length > 0,
  };
};

export const editFormFrom = (agent: Partial<Pick<Agent, keyof EditFormData>>): EditFormData => ({
  bio: agent.bio || '',
  specializations: agent.specializations || [],
  yearsOfExperience: agent.yearsOfExperience || 0,
  languages: agent.languages || [],
  serviceAreas: agent.serviceAreas || [],
  websiteUrl: agent.websiteUrl || '',
  facebookUrl: agent.facebookUrl || '',
  instagramUrl: agent.instagramUrl || '',
  linkedinUrl: agent.linkedinUrl || '',
  officeAddress: agent.officeAddress || '',
  officePhone: agent.officePhone || '',
});

export const BIO_MAX = 5000;

const isValidUrl = (url: string): boolean => {
  if (!url || !url.trim()) return true;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export type EditFormProblem = { kind: 'bioTooLong' } | { kind: 'invalidUrl'; field: 'website' | 'Facebook' | 'Instagram' | 'LinkedIn' };

/** The first thing that stops the form from being saved, or null. */
export const editFormProblem = (form: EditFormData): EditFormProblem | null => {
  if (form.bio && form.bio.length > BIO_MAX) return { kind: 'bioTooLong' };
  const links = [['website', form.websiteUrl], ['Facebook', form.facebookUrl], ['Instagram', form.instagramUrl], ['LinkedIn', form.linkedinUrl]] as const;
  const bad = links.find(([, value]) => !isValidUrl(value));
  return bad ? { kind: 'invalidUrl', field: bad[0] } : null;
};

/** The form as it is sent: trimmed, without empty list entries. */
export const sanitizeEditForm = (form: EditFormData): EditFormData => ({
  ...form,
  bio: form.bio.trim(),
  specializations: form.specializations.filter(s => s.trim()),
  languages: form.languages.filter(l => l.trim()),
  serviceAreas: form.serviceAreas.filter(a => a.trim()),
  websiteUrl: form.websiteUrl.trim(),
  facebookUrl: form.facebookUrl.trim(),
  instagramUrl: form.instagramUrl.trim(),
  linkedinUrl: form.linkedinUrl.trim(),
  officeAddress: form.officeAddress.trim(),
  officePhone: form.officePhone.trim(),
});

/** Adds a trimmed value to a list field unless empty or already there. */
export const withListItem = (form: EditFormData, field: EditListField, value: string): EditFormData => {
  const item = value.trim();
  return item && !form[field].includes(item) ? { ...form, [field]: [...form[field], item] } : form;
};

export const withoutListItem = (form: EditFormData, field: EditListField, index: number): EditFormData =>
  ({ ...form, [field]: form[field].filter((_, i) => i !== index) });

export const appraisalMessage = (form: AppraisalFormData): string =>
  `Property Appraisal Request:\n\nAddress: ${form.address}\nProperty Type: ${form.propertyType}\nNotes: ${form.notes || 'No additional notes'}`;

export const consultationMessage = (form: ConsultationFormData): string =>
  `Consultation Request:\n\nPreferred Date: ${form.date}\nPreferred Time: ${form.time}\nTopic: ${form.topic}\nNotes: ${form.notes || 'No additional notes'}`;

const isOther = (agent: Pick<Agent, 'id' | 'userId'>) => (a: Agent) => a.id !== agent.id && a.userId !== agent.userId;

/** Up to 4 colleagues from the agent's agency. */
export const agencyColleagues = (agents: Agent[], agent: Pick<Agent, 'id' | 'userId'>): Agent[] =>
  agents.filter(isOther(agent)).slice(0, 4);

/** Up to 4 other agents in the same city or country. */
export const nearbyAgents = (agents: Agent[], agent: Pick<Agent, 'id' | 'userId' | 'city' | 'country'>): Agent[] =>
  agents.filter(a => isOther(agent)(a) && (a.city === agent.city || a.country === agent.country)).slice(0, 4);
