// Agency domain types

import { User, Testimonial } from './user.types';
import type {
  AgencyProfileDTO, AgencySalesStatsDTO, AgencyScoreBreakdownDTO, BusinessHoursDTO,
} from '@/backend/src/contracts/agency';
import type { AgentScoreBreakdownDTO } from '@/backend/src/contracts/agent';

/** Not an API field (the API's agency has no type): kept for older screens. */
export type AgencyType = 'standard' | 'luxury' | 'commercial' | 'boutique' | 'team';

// The API's shapes, from its contract (shared with the API and the functions).
export type BusinessHours = BusinessHoursDTO;
export type AgencySalesStats = AgencySalesStatsDTO;
export type AgencyScoreBreakdown = AgencyScoreBreakdownDTO;
export type AgentScoreBreakdown = AgentScoreBreakdownDTO;

/** The agency's public profile (the API's contract) plus what only its own team is sent. */
export interface Agency extends AgencyProfileDTO {
  type?: AgencyType;
  agents?: Agent[];
  ownerId?: string | { _id: string; name: string; email: string; role?: string };
  admins?: string[];
  invitationCode?: string;
  subscription?: {
    status: 'active' | 'trial' | 'expired' | 'canceled';
    startDate?: string;
    expiresAt?: string;
    amount?: number;
    currency?: string;
    autoRenew?: boolean;
    listingsLimit?: number;
  };
  agentCoupons?: {
    coupons: Array<{
      code: string;
      status: 'available' | 'used' | 'expired';
      generatedAt?: string;
      expiresAt?: string;
      usedBy?: { _id: string; name: string; email: string } | null;
      usedAt?: string;
    }>;
    available: number;
    used: number;
    expired: number;
    canGenerateMore: boolean;
  };
}

export interface Agent extends User {
  userId?: string;
  licenseCountry?: string;
  licenseStatus?: 'none' | 'pending' | 'verified' | 'rejected';
  totalSalesValue: number;
  propertiesSold: number;
  activeListings: number;
  rating: number;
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
  teamSize?: number;
  minPrice?: number;
  maxPrice?: number;
  receiveInquiries?: boolean;
  averageprice?: number;
  certifications?: string[];
  recentsales?: {
    propertyId: string;
    soldPrice: number;
    soldDate: string;
  }[];
  awards?: string[];
  agencyLogo?: string;
  agencySlug?: string;
  agencyGradient?: string;
  agencyCoverImage?: string;
  agencyType?: AgencyType;
  score?: number;
  scoreBreakdown?: AgentScoreBreakdown;
}

export interface AgencyFilters {
  city?: string;
  search?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
}

export interface JoinRequest {
  _id: string;
  agencyId: string;
  userId: string;
  message?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}
