/**
 * An agency's public profile as the API sends it (`/api/agencies`,
 * `/api/agencies/:slug`): the agency's own fields. Members, owner, admins and
 * coupons come only to the agency's own team and are not part of it.
 * See README.md.
 */
import type { ImagePositionDTO } from './common';

export interface BusinessHoursDTO {
  monday?: string;
  tuesday?: string;
  wednesday?: string;
  thursday?: string;
  friday?: string;
  saturday?: string;
  sunday?: string;
}

/** Sales figures the agency directory adds. */
export interface AgencySalesStatsDTO {
  salesLast12Months: number;
  totalSales: number;
  minPrice: number;
  maxPrice: number;
  averagePrice: number;
}

/** The parts of the server's agency score. */
export interface AgencyScoreBreakdownDTO {
  listings: number;
  team: number;
  experience: number;
  featured: number;
}

export interface AgencyProfileDTO {
  _id: string;
  /** The public (obfuscated) id most responses send beside `_id`. */
  id?: string;
  /** "{country}/{name}". */
  slug?: string;
  name: string;
  description?: string;
  logo?: string;
  logoPosition?: ImagePositionDTO;
  coverImage?: string;
  coverPosition?: ImagePositionDTO;
  /** A banner gradient, by preset id or classes, used without a cover image. */
  coverGradient?: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  country?: string;
  zipCode?: string;
  lat?: number;
  lng?: number;
  website?: string;
  /** Official business registration or tax id. */
  registrationNumber?: string;
  specialties?: string[];
  specializations?: string[];
  serviceAreas?: string[];
  certifications?: string[];
  languages?: string[];
  facebookUrl?: string;
  instagramUrl?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
  businessHours?: BusinessHoursDTO;
  totalProperties: number;
  totalAgents: number;
  totalListings?: number;
  yearsInBusiness?: number;
  isFeatured: boolean;
  /** ISO dates. */
  featuredStartDate?: string;
  featuredEndDate?: string;
  adRotationOrder?: number;
  salesStats?: AgencySalesStatsDTO;
  score?: number;
  scoreBreakdown?: AgencyScoreBreakdownDTO;
  createdAt?: string;
  updatedAt?: string;
}
