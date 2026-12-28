import { logger } from '../../../utils/logger';

/**
 * Somebody's plan started, changed or ended: their account, their place in an
 * agency and their hidden listings follow. Loaded on use, because agencies
 * build on this module.
 */
const agencies = () => import('../../agencies');

/** A failure never undoes a payment; the regular check of all agencies does the same work again. */
const without = async (what: string, work: () => Promise<unknown>): Promise<void> => {
  try {
    await work();
  } catch (error) {
    logger.error(`${what} failed:`, error instanceof Error ? error.message : error);
  }
};

export const planChanged = (userId: unknown): Promise<void> =>
  without('Following a plan change', async () => (await agencies()).followPlanChange(userId));

/** An agency plan was refunded: the agency runs only as long as what is still paid. */
export const agencyPlanTakenBack = (ownerId: unknown): Promise<void> =>
  without('Shortening an agency plan', async () => (await agencies()).cutAgencyPlan(ownerId));

/** Staff set an agency's dates by hand. */
export const agencyPlanGiven = async (agencyId: unknown, dates: { startsAt: Date; expiresAt: Date }): Promise<void> =>
  (await agencies()).agencyPlanStarted(agencyId, dates);
