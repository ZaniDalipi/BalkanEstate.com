/** Switching between buyer, private seller and agent from My Account. */
import type { AccountSubscription, AccountUser, Role } from './accountUser';

/** The roles a user can pick on their profile, in order. */
export const PICKABLE_ROLES = ['buyer', 'private_seller', 'agent'] as const;
export type PickableRole = typeof PICKABLE_ROLES[number];

/** Platform admins don't pick a role on their profile. */
export const picksRole = (role: Role): boolean => role !== 'admin' && role !== 'super_admin';

/** Agents can't go back to being buyers. */
export const canPickRole = (originalRole: Role, role: Role): boolean => !(originalRole === 'agent' && role === 'buyer');

/** Agency members must leave their agency before becoming private sellers. */
export const blockedByAgency = (role: Role, agencyId: string | undefined): boolean => role === 'private_seller' && !!agencyId;

/**
 * What a switch still needs before it can be sent: a licence (a first-time
 * agent), a phone (agents and sellers need one), or nothing.
 */
export const roleSwitchNeeds = (user: Pick<AccountUser, 'licenseNumber' | 'phone'>, role: Role): 'license' | 'phone' | null => {
  if (role === 'agent' && !user.licenseNumber) return 'license';
  if ((role === 'agent' || role === 'private_seller') && !user.phone) return 'phone';
  return null;
};

/** The licence dialog asks only for a phone when a phone-less user becomes a private seller. */
export const asksPhoneOnly = (role: Role | null, user: Pick<AccountUser, 'phone'>): boolean => role === 'private_seller' && !user.phone;

/** An active (or trial) Pro monthly or yearly plan: such agents may join an agency from the licence dialog. */
export const hasProSubscription = (sub: AccountSubscription | undefined): boolean =>
  sub?.tier === 'pro' && (sub.plan === 'pro_monthly' || sub.plan === 'pro_yearly') && (sub.status === 'active' || sub.status === 'trial');

/** What the hint card says about a role (English; the translation keys exist but aren't used yet). */
export interface RoleHint {
  title: string;
  description: string;
  features: string[];
}

export const ROLE_HINTS: Record<Role, RoleHint> = {
  buyer: {
    title: 'Buyer',
    description: 'Browse and save properties. No listing or agent features.',
    features: ['Search & filter all properties', 'Save favourite listings', 'Request viewings & contact agents'],
  },
  private_seller: {
    title: 'Private Seller',
    description: 'List your own properties without agency affiliation.',
    features: ['Post up to your plan\'s listing limit', 'Manage & promote your listings', 'Receive direct buyer inquiries'],
  },
  agent: {
    title: 'Real Estate Agent',
    description: 'Full professional tools. Requires a valid license number.',
    features: ['Agent profile & verified badge', 'Higher listing limits & promotions', 'Join or manage an agency'],
  },
  admin: { title: 'Admin', description: 'Platform administration.', features: [] },
  super_admin: { title: 'Super Admin', description: 'Full platform administration.', features: [] },
};
