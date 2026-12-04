/**
 * Rules of the "Current agency" section in an agent's account: who counts as an
 * agent, the agency coupon format, and how the current agency is labelled.
 */

/** An agency registration coupon as this form accepts it (`ABC-1A2B3C4D`). */
export const AGENT_COUPON_FORMAT = /^[A-Z0-9]{2,6}-[A-Z0-9]{8}$/;

/** Whether an error message is about the user's plan (the form then links to the plans). */
export const isSubscriptionError = (msg: string): boolean =>
  /subscription|upgrade|plan required|pro required/i.test(msg);

export interface AgentCandidate {
  availableRoles?: readonly string[];
  role?: string;
  agentId?: string | null;
  licenseNumber?: string | null;
}

/** A registered agent: has the role (current or available), an agent id or a licence. */
export const isAgentUser = (user: AgentCandidate): boolean =>
  !!user.availableRoles?.includes('agent') || user.role === 'agent' || !!user.agentId || !!user.licenseNumber;

/** The name stored for agents outside any agency. */
const INDEPENDENT = 'Independent Agent';

/**
 * The agency shown as current: one just joined here first, else the stored name
 * (the independent placeholder shown translated as `independentLabel`).
 */
export const currentAgencyStatus = (
  storedName: string | null | undefined,
  justJoinedName: string | undefined,
  independentLabel: string,
): { label: string; isIndependent: boolean } => {
  const hasStored = !!storedName && storedName !== INDEPENDENT;
  return {
    label: justJoinedName || (hasStored ? storedName : independentLabel),
    isIndependent: !justJoinedName && !hasStored,
  };
};

/** The message for an agency coupon the server refused, by its error code (null: the server's message). */
export const managementRedeemError = (code: string | null | undefined): { key: string; defaultValue: string } | null => {
  const base = 'common:ui.agencyManagementSection.';
  switch (code) {
    case 'INVALID_COUPON':
      return { key: `${base}invalidCouponCodePleaseCheck`, defaultValue: 'Invalid coupon code. Please check the code and try again.' };
    case 'COUPON_ALREADY_USED':
      return { key: `${base}thisCouponHasAlreadyBeen`, defaultValue: 'This coupon has already been used by another agent.' };
    case 'COUPON_EXPIRED':
      return { key: `${base}thisCouponHasExpiredAnd`, defaultValue: 'This coupon has expired and can no longer be redeemed.' };
    case 'COUPON_NOT_FOUND':
      return { key: `${base}couponNotFoundPleaseVerify`, defaultValue: 'Coupon not found. Please verify the code is correct.' };
    case 'AGENCY_SUBSCRIPTION_INACTIVE':
      return { key: `${base}theAgencySubscriptionIsNo`, defaultValue: 'The agency subscription is no longer active. This coupon cannot be redeemed.' };
    default:
      return null;
  }
};

/** One of the signed-in agent's own join requests (`GET /agency-join-requests/my-requests`, agency populated). */
export interface AgentJoinRequest {
  _id?: string;
  id?: string;
  agencyId?: { _id?: string; name?: string } | string | null;
  status: 'pending' | 'approved' | 'rejected';
  message?: string;
  requestedAt?: string;
  createdAt?: string;
}

export const pendingAgentRequests = (requests: readonly AgentJoinRequest[] | undefined): AgentJoinRequest[] =>
  (requests || []).filter(r => r.status === 'pending');

/** The agency's name on a request, when the server populated it. */
export const requestAgencyName = (request: AgentJoinRequest): string | undefined =>
  request.agencyId && typeof request.agencyId === 'object' ? request.agencyId.name : undefined;

/** When the request was sent (`requestedAt`; older records: `createdAt`). */
export const requestSentAt = (request: AgentJoinRequest): string | undefined => request.requestedAt || request.createdAt;
