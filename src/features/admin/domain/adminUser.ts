/** A user as the admin user list shows it. */
export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  avatarUrl?: string;
  /** Their generated character, shown when there is no uploaded photo. */
  avatarOptions?: string;
  gender?: 'male' | 'female' | 'other';
  city?: string;
  country?: string;
  isSubscribed: boolean;
  isEmailVerified?: boolean;
  subscriptionType?: string;
  subscriptionPlan?: string;
  subscriptionProductName?: string;
  subscriptionStatus?: string;
  subscriptionExpiresAt?: string;
  subscriptionStartedAt?: string;
  subscriptionSource?: string;
  subscriptionRenewalDate?: string;
  activeSubscriptionId?: string;
  activeListingsLimit?: number;
  agencyName?: string;
  agencyId?: string;
  licenseNumber?: string;
  licenseCountry?: string;
  licenseVerified?: boolean;
  licenseStatus?: 'none' | 'pending' | 'verified' | 'rejected';
  isEnterpriseTier?: boolean;
  createdAt: string;
  lastLogin?: string;
  stats?: {
    totalViews?: number;
    totalInquiries?: number;
    activeListings?: number;
  };
  subscription?: {
    tier?: string;
    status?: string;
    listingsLimit?: number;
    activeListingsCount?: number;
    listingsCreatedThisMonth?: number;
    monthResetDate?: string;
    privateSellerCount?: number;
    agentCount?: number;
  };
}
