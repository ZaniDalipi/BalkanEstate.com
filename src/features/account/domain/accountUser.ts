/**
 * The signed-in user as My Account reads it. Structural, so both `User` types
 * (the legacy `types.ts` one and `src/shared/types`) fit.
 */
export type Role = 'buyer' | 'private_seller' | 'agent' | 'admin' | 'super_admin';
export type Gender = 'male' | 'female' | 'other';

export interface AccountSubscription {
  tier?: string;
  plan?: string;
  status?: string;
  listingsLimit?: number;
}

export interface AccountUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  gender?: Gender;
  city?: string;
  country?: string;
  address?: string;
  lat?: number;
  lng?: number;
  avatarUrl?: string;
  avatarOptions?: string;
  agencyId?: string;
  agencyName?: string;
  agentId?: string;
  licenseNumber?: string;
  licenseVerified?: boolean;
  languages?: string[];
  specializations?: string[];
  serviceAreas?: string[];
  yearsOfExperience?: number;
  hasPassword?: boolean;
  provider?: string;
  subscription?: AccountSubscription;
}
