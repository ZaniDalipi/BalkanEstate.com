/** The usage counters a subscription starts with when the user had none. */
const ZERO_COUNTERS = { activeListingsCount: 0, privateSellerCount: 0, agentCount: 0 };

/**
 * The changes to the signed-in user after they leave their agency.
 *
 * When the agency paid for their plan, the API sends a free-tier snapshot
 * (tier, status, limits, coupons). It is merged into the current subscription
 * so the usage counters the snapshot doesn't carry (active listings, monthly
 * count…) are kept; replacing the whole object used to drop them until reload.
 */
export const userAfterLeavingAgency = <Current extends object, Snapshot extends object>(
  current: { subscription?: Current | null },
  result: { subscription?: Snapshot },
  agencyName: string,
): { agencyId: null; agencyName: string; subscription?: Current & Snapshot } => {
  const changes: { agencyId: null; agencyName: string; subscription?: Current & Snapshot } = { agencyId: null, agencyName };
  if (!result.subscription) return changes;
  changes.subscription = (current.subscription
    ? { ...current.subscription, ...result.subscription }
    : { ...ZERO_COUNTERS, ...result.subscription }) as Current & Snapshot;
  return changes;
};
