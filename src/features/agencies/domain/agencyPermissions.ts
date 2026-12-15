import type { AgencyDetail, AgencyMember } from './agencyTypes';

/** The signed-in user's fields the agency page's rules read. */
export interface AgencyViewer {
  id?: string;
  _id?: string;
  role?: string;
  agencyId?: string | null;
  subscription?: { tier?: string; status?: string };
}

/**
 * What the viewer may do on an agency page. These are the page's existing
 * conditions, unchanged: note that `canManageMembers` (the buttons) is the
 * owner only, while the remove handler itself accepts any agency admin.
 */
export interface AgencyPermissions {
  /** The owner's id, whether `ownerId` came populated or as an id. */
  ownerId: string | undefined;
  isOwner: boolean;
  /** The owner, or listed in `admins`. */
  isAdmin: boolean;
  isPlatformAdmin: boolean;
  /** Listed among the agency's members. */
  isAlreadyMember: boolean;
  /** The user's own `agencyId` is this agency. */
  isUserInThisAgency: boolean;
  hasProSubscription: boolean;
  canRequestToJoin: boolean;
  /** Sees the promotion coupons card. */
  canSeeCoupons: boolean;
  /** Has the coupon codes loaded (signed in and sees the card). */
  loadsCoupons: boolean;
  /** Sees the stats, registration codes and invitation code. */
  canSeeAdminInfo: boolean;
}

const sameId = (a: unknown, b: unknown) => String(a) === String(b);

/** Whether `memberId` is the viewer (by either of the viewer's ids). */
export const isViewer = (viewer: AgencyViewer | null | undefined, memberId: string | undefined): boolean =>
  !!viewer && !!memberId && (sameId(memberId, viewer.id) || sameId(memberId, viewer._id));

export const agencyOwnerId = (agency: Pick<AgencyDetail, 'ownerId'>): string | undefined => {
  const owner = agency.ownerId;
  if (typeof owner === 'string') return owner;
  return owner ? owner._id : undefined;
};

export const getAgencyPermissions = (
  agency: Pick<AgencyDetail, '_id' | 'ownerId' | 'admins'>,
  members: readonly AgencyMember[],
  viewer: AgencyViewer | null | undefined,
  isAuthenticated: boolean,
): AgencyPermissions => {
  const ownerId = agencyOwnerId(agency);
  const isOwner = !!ownerId && isViewer(viewer, ownerId);
  const isAdmin = isOwner || (!!viewer && !!agency.admins?.some(adminId => isViewer(viewer, String(adminId))));
  const isPlatformAdmin = viewer?.role === 'admin' || viewer?.role === 'super_admin';
  const isAlreadyMember = !!viewer && members.some(member => {
    const memberUserId = member.userId || member.agentId || member._id || member.id;
    return sameId(memberUserId, viewer.id || viewer._id);
  });
  const isUserInThisAgency = !!viewer?.agencyId && sameId(viewer.agencyId, agency._id);
  const tier = viewer?.subscription?.tier;
  const status = viewer?.subscription?.status;
  const hasProSubscription = tier === 'pro' && (status === 'active' || status === 'trial');
  // Agents without Pro may still join: a coupon code grants Pro.
  const canRequestToJoin = isAuthenticated && viewer?.role === 'agent' && !isOwner && !isAdmin
    && !viewer?.agencyId && !isAlreadyMember && !isUserInThisAgency;

  const canSeeCoupons = isAdmin || isPlatformAdmin || isAlreadyMember || isUserInThisAgency;

  return {
    ownerId,
    isOwner,
    isAdmin,
    isPlatformAdmin,
    isAlreadyMember,
    isUserInThisAgency,
    hasProSubscription,
    canRequestToJoin,
    canSeeCoupons,
    loadsCoupons: isAuthenticated && canSeeCoupons,
    canSeeAdminInfo: isAdmin || isPlatformAdmin,
  };
};
