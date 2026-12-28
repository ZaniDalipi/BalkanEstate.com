import { AGENCY_AGENT_LIMITS } from '../config/subscriptionConstants';

/** The plan an agency's code gives. */
export const AGENCY_AGENT_PRODUCT_ID = 'agency_agent_yearly';

export const isAgencyAgentProduct = (productId?: string | null): boolean =>
  !!productId?.includes('agency_agent');

/** Private listings a month for an agent with a code: the product's number, set by the admin. */
export const agencyAgentListingLimit = (product?: { listingsLimit?: number } | null): number =>
  product?.listingsLimit || AGENCY_AGENT_LIMITS.LISTINGS_PER_MONTH;
