/**
 * Agents as the API sends them (`/api/agents`, `/api/agents/:slug`, the
 * leaderboard, saved agents): the agent document with its user and agency
 * populated, or only their ids. See README.md.
 */
import type { Gender } from './common';

export const LICENSE_STATUSES = ['none', 'pending', 'verified', 'rejected'] as const;
export type LicenseStatus = typeof LICENSE_STATUSES[number];

/** A client's review of an agent; `userId` is populated with its writer. */
export interface TestimonialDTO {
  quote: string;
  clientName: string;
  rating: number;
  createdAt?: string;
  userId?: {
    _id: string;
    id?: string;
    name: string;
    avatarUrl?: string;
    avatarOptions?: string;
    gender?: Gender;
  };
}

/** The parts of the server's agent score. */
export interface AgentScoreBreakdownDTO {
  rating: number;
  sales: number;
  active: number;
  reviews: number;
}

/** The populated `userId`: the account behind the agent profile. */
export interface AgentUserDTO {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  avatarUrl?: string;
  avatarOptions?: string | null;
  gender?: Gender;
  city?: string;
  country?: string;
  address?: string;
}

/** The populated `agencyId`: the agency the agent belongs to. */
export interface AgentAgencyDTO {
  _id?: string;
  id?: string;
  name?: string;
  logo?: string;
  coverGradient?: string;
  coverImage?: string;
  slug?: string;
}

/** An agent. Endpoints send different selections, so every field may be missing. */
export interface AgentDTO {
  _id?: string;
  id?: string;
  userId?: AgentUserDTO | string | null;
  agencyId?: AgentAgencyDTO | string | null;
  agencyName?: string;
  agentId?: string;
  licenseNumber?: string;
  licenseCountry?: string;
  licenseVerified?: boolean;
  /** ISO date. */
  licenseVerificationDate?: string;
  licenseStatus?: LicenseStatus;
  testimonials?: TestimonialDTO[];
  rating?: number;
  totalSalesValue?: number;
  totalSales?: number;
  activeListings?: number;
  totalReviews?: number;
  bio?: string;
  specializations?: string[];
  yearsOfExperience?: number;
  languages?: string[];
  serviceAreas?: string[];
  websiteUrl?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  linkedinUrl?: string;
  officeAddress?: string;
  officePhone?: string;
  lat?: number;
  lng?: number;
  score?: number;
  scoreBreakdown?: AgentScoreBreakdownDTO | null;
}
