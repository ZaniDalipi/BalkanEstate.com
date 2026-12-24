import type { Property, User } from '../../../shared/types/models';
import {
  createListing as apiCreateListing,
  updateListing as apiUpdateListing,
  listingActions,
  propertyKeys,
} from '../../../features/properties';
import { dispatchSession, sessionNow } from '../../../features/auth';
import { refreshResidenceViews } from '../../../features/developments';
import { queryClient } from '../../config/queryClient';

/** The owner's create/update: the listing, the residence views and the user's plan counts. */
export const listingWrites = {
  async createListing(property: Property): Promise<Property> {
    const result = await apiCreateListing(property);
    listingActions.add(result.property);
    void refreshResidenceViews(queryClient);
    // The server sends the new listing counts: merge them into the plan.
    if (result.updatedSubscription) {
      const subscription = { ...sessionNow().currentUser?.subscription, ...result.updatedSubscription } as User['subscription'];
      dispatchSession({ type: 'UPDATE_USER', payload: { subscription } });
    }
    return result.property;
  },

  async updateListing(property: Property): Promise<Property> {
    // Optimistic: show what the user submitted, then the server's answer.
    listingActions.replace(property);
    const updatedProperty = await apiUpdateListing(property);
    listingActions.replace(updatedProperty);
    // The listing's page and a residence's unit read it through the query cache.
    void queryClient.invalidateQueries({ queryKey: propertyKeys.detail(updatedProperty.id) });
    void refreshResidenceViews(queryClient);
    return updatedProperty;
  },
};
