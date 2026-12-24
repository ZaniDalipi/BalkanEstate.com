import { Dispatch, useCallback, useMemo } from 'react';
import type { AppAction, Property, User } from '../../../shared/types/models';
import {
  createListing as apiCreateListing,
  updateListing as apiUpdateListing,
  listingActions,
  propertyKeys,
} from '../../../features/properties';
import { refreshResidenceViews } from '../../../features/developments';
import { queryClient } from '../../config/queryClient';

/**
 * The owner's create/update: kept here while they still change the signed-in
 * user's plan (the session part of the app state). The loaded listings
 * themselves live in the properties feature.
 */
export const useListingActions = (currentUser: User | null, dispatch: Dispatch<AppAction>) => {
  const createListing = useCallback(async (property: Property) => {
    const result = await apiCreateListing(property);
    listingActions.add(result.property);
    void refreshResidenceViews(queryClient);
    // The server sends the new listing counts: merge them into the plan.
    if (result.updatedSubscription) {
      const subscription = { ...currentUser?.subscription, ...result.updatedSubscription } as User['subscription'];
      dispatch({ type: 'UPDATE_USER', payload: { subscription } });
    }
    return result.property;
  }, [currentUser, dispatch]);

  const updateListing = useCallback(async (property: Property) => {
    // Optimistic: show what the user submitted, then the server's answer.
    listingActions.replace(property);
    const updatedProperty = await apiUpdateListing(property);
    listingActions.replace(updatedProperty);
    // The listing's page and a residence's unit read it through the query cache.
    void queryClient.invalidateQueries({ queryKey: propertyKeys.detail(updatedProperty.id) });
    void refreshResidenceViews(queryClient);
    return updatedProperty;
  }, []);

  return useMemo(() => ({ createListing, updateListing }), [createListing, updateListing]);
};
