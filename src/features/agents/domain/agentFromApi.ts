/**
 * Agents as the server sends them (the agent document with its user and
 * agency populated, or only their ids) turned into the `Agent` the screens read.
 */
import { UserRole, type Agent, type AgentScoreBreakdown, type Testimonial } from '@/src/shared/types';

export interface RawAgentUser {
  _id?: string; id?: string; name?: string; email?: string; phone?: string;
  avatarUrl?: string; avatarOptions?: string | null; gender?: Agent['gender'];
  city?: string; country?: string; address?: string;
}

export interface RawAgentAgency {
  _id?: string; id?: string; logo?: string; coverGradient?: string; coverImage?: string; slug?: string;
}

export interface RawAgent {
  _id?: string; id?: string;
  userId?: RawAgentUser | string | null;
  agencyId?: RawAgentAgency | string | null;
  agencyName?: string; agentId?: string;
  licenseNumber?: string; licenseCountry?: string; licenseVerified?: boolean; licenseVerificationDate?: Agent['licenseVerificationDate'];
  licenseStatus?: Agent['licenseStatus'];
  testimonials?: Testimonial[]; rating?: number; totalSalesValue?: number; totalSales?: number;
  activeListings?: number; totalReviews?: number; bio?: string; specializations?: string[];
  yearsOfExperience?: number; languages?: string[]; serviceAreas?: string[];
  websiteUrl?: string; facebookUrl?: string; instagramUrl?: string; linkedinUrl?: string;
  officeAddress?: string; officePhone?: string; lat?: number; lng?: number;
  score?: number; scoreBreakdown?: AgentScoreBreakdown | null;
}

const objectOf = <T extends object>(value: T | string | null | undefined): Partial<T> =>
  (value && typeof value === 'object' ? value : {});

/** The id of a populated reference (`pick` chooses which id), else the reference as it came. */
const refId = <T extends { _id?: string; id?: string }>(value: T | string | null | undefined, pick: (o: T) => string | undefined): unknown => {
  if (value && typeof value === 'object') return pick(value) || value;
  return value || {};
};

const common = (raw: RawAgent) => {
  const user = objectOf<RawAgentUser>(raw.userId);
  const agency = objectOf<RawAgentAgency>(raw.agencyId);
  return {
    name: user.name || '', email: user.email || '', phone: user.phone || '',
    avatarUrl: user.avatarUrl, avatarOptions: user.avatarOptions || null, gender: user.gender || 'male',
    city: user.city, country: user.country, address: user.address,
    role: UserRole.AGENT,
    agencyName: raw.agencyName,
    agencyLogo: agency.logo, agencyGradient: agency.coverGradient, agencyCoverImage: agency.coverImage, agencySlug: agency.slug,
    agentId: raw.agentId,
    licenseNumber: raw.licenseNumber, licenseVerified: raw.licenseVerified, licenseVerificationDate: raw.licenseVerificationDate,
    testimonials: raw.testimonials || [],
    rating: raw.rating || 0,
    totalSalesValue: raw.totalSalesValue || 0,
    propertiesSold: raw.totalSales || 0,
    activeListings: raw.activeListings || 0,
    totalReviews: raw.totalReviews || 0,
    isSubscribed: false,
    bio: raw.bio, specializations: raw.specializations || [], yearsOfExperience: raw.yearsOfExperience,
    languages: raw.languages || [], serviceAreas: raw.serviceAreas || [],
    websiteUrl: raw.websiteUrl, facebookUrl: raw.facebookUrl, instagramUrl: raw.instagramUrl, linkedinUrl: raw.linkedinUrl,
    officeAddress: raw.officeAddress, officePhone: raw.officePhone,
    lat: raw.lat, lng: raw.lng,
  };
};

const agencyIdOf = (id: unknown): string | undefined => (id ? String(id) : undefined);

/** An agent with its licence state and the server's score (profiles, the leaderboard, saved agents). */
export const toAgent = (raw: RawAgent): Agent => ({
  ...common(raw),
  id: raw.id || raw._id,
  userId: String(refId(raw.userId, u => u.id || u._id)),
  agencyId: agencyIdOf(refId(raw.agencyId, a => a.id || a._id)),
  licenseCountry: raw.licenseCountry,
  licenseStatus: raw.licenseStatus || (raw.licenseVerified ? 'verified' : raw.licenseNumber ? 'pending' : 'none'),
  score: typeof raw.score === 'number' && raw.score > 0 ? raw.score : undefined,
  scoreBreakdown: raw.scoreBreakdown ?? undefined,
});

/**
 * An agent as the agents directory has always read it: without the licence
 * state or the server's score, so the directory scores agents itself.
 */
export const toListedAgent = (raw: RawAgent): Agent => ({
  ...common(raw),
  id: raw._id || raw.id,
  userId: String(refId(raw.userId, u => u._id)),
  agencyId: agencyIdOf(refId(raw.agencyId, a => a._id)),
});
