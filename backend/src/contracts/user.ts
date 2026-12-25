/**
 * The account's value lists as the User schema stores them and the API sends
 * them: roles, sign-in providers, and the subscription tiers and statuses.
 * See README.md.
 */

/** Every role an account can hold (and switch between, for the dual-role ones). */
export const USER_ROLES = ['buyer', 'private_seller', 'agent', 'admin', 'super_admin'] as const;
export type UserRoleValue = (typeof USER_ROLES)[number];

/** How the account signs in. */
export const AUTH_PROVIDERS = ['local', 'google', 'facebook', 'apple'] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

/** The unified subscription's tier (`user.subscription.tier`). */
export const SUBSCRIPTION_TIERS = ['free', 'pro', 'agency_owner', 'agency_agent', 'buyer'] as const;
export type SubscriptionTier = (typeof SUBSCRIPTION_TIERS)[number];

/** The unified subscription's status (`user.subscription.status`). */
export const SUBSCRIPTION_STATUSES = ['active', 'canceled', 'expired', 'trial', 'grace', 'pending_cancellation'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

/** The older per-user subscription status (`user.subscriptionStatus`). */
export const LEGACY_SUBSCRIPTION_STATUSES = ['active', 'expired', 'trial', 'grace', 'canceled'] as const;
export type LegacySubscriptionStatus = (typeof LEGACY_SUBSCRIPTION_STATUSES)[number];
