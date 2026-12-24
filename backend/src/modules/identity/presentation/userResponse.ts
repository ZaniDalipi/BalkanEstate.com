/** What the client may know about the signed-in user. */
import { IUser } from '../../users/models';

/**
 * Build a sanitized user response object for public-facing auth endpoints (login/signup).
 * Only includes fields the frontend needs; strips internal/sensitive details.
 */
export const buildSafeUserResponse = (user: IUser) => ({
  id: String(user._id),
  email: user.email,
  name: user.name,
  phone: user.phone,
  role: user.role,
  provider: user.provider || 'local',
  hasPassword: !!user.password,
  avatarUrl: user.avatarUrl ?? null,
  avatarOptions: user.avatarOptions ?? null,
  gender: user.gender,
  city: user.city,
  country: user.country,
  isSubscribed: user.isSubscribed,
  isEmailVerified: user.isEmailVerified,
  activeListingsLimit: user.getActiveListingsLimit(),
  // Only include agent/agency fields if user is an agent
  ...(user.role === 'agent' ? {
    agencyId: user.agencyId ? String(user.agencyId) : undefined,
    agencyName: user.agencyName,
    agentId: user.agentId,
    licenseNumber: user.licenseNumber,
    trialActive: user.isTrialActive(),
    trialEndDate: user.trialEndDate,
    trialExpiring: user.isTrialExpiring(),
  } : {}),
  // Subscription info — include all fields needed by frontend limit checks
  subscriptionPlan: user.subscriptionPlan,
  subscription: user.subscription ? {
    tier: user.subscription.tier,
    status: user.subscription.status,
    listingsLimit: user.subscription.listingsLimit,
    activeListingsCount: user.subscription.activeListingsCount,
    listingsCreatedThisMonth: user.subscription.listingsCreatedThisMonth || 0,
    monthResetDate: user.subscription.monthResetDate,
    promotionCoupons: user.subscription.promotionCoupons,
    savedSearchesLimit: user.subscription.savedSearchesLimit,
    expiresAt: user.subscription.expiresAt,
  } : undefined,
});
