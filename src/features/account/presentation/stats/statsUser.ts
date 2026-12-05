import type { Role } from '../../domain/accountUser';

/** The user fields the statistics tab reads. */
export interface StatsUser {
  id: string;
  role: Role;
  listingsCount?: number;
  totalListingsCreated?: number;
  agencyName?: string;
  licenseVerified?: boolean;
  licenseNumber?: string;
  subscriptionPlan?: string;
  isSubscribed?: boolean;
}
