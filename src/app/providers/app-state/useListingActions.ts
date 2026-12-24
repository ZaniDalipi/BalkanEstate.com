import { Dispatch, useCallback, useMemo } from 'react';
import type { AppAction, Filters, Property, User } from '../../../shared/types/models';
import {
  getProperties as apiGetProperties,
  createListing as apiCreateListing,
  updateListing as apiUpdateListing,
  propertyKeys,
} from '../../../features/properties';
import { refreshResidenceViews } from '../../../features/developments';
import { queryClient } from '../../config/queryClient';

const messageOf = (e: unknown) => (e as { message?: string } | null | undefined)?.message;

/** Loading the listings into the app state, and the owner's create/update. */
export const useListingActions = (currentUser: User | null, dispatch: Dispatch<AppAction>) => {
  const fetchProperties = useCallback(async (filters?: Filters) => {
    dispatch({ type: 'PROPERTIES_LOADING' });
    try {
      const properties = await apiGetProperties(filters, { limit: 3000 });
      dispatch({ type: 'PROPERTIES_SUCCESS', payload: properties });
    } catch (e) {
      dispatch({ type: 'PROPERTIES_ERROR', payload: messageOf(e) || 'Failed to fetch properties.' });
    }
  }, [dispatch]);

  const createListing = useCallback(async (property: Property) => {
    const result = await apiCreateListing(property);
    dispatch({ type: 'ADD_PROPERTY', payload: result.property });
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
    dispatch({ type: 'UPDATE_PROPERTY', payload: property });
    const updatedProperty = await apiUpdateListing(property);
    dispatch({ type: 'UPDATE_PROPERTY', payload: updatedProperty });
    // The listing's page and a residence's unit read it through the query cache.
    void queryClient.invalidateQueries({ queryKey: propertyKeys.detail(updatedProperty.id) });
    void refreshResidenceViews(queryClient);
    return updatedProperty;
  }, [dispatch]);

  return useMemo(() => ({ fetchProperties, createListing, updateListing }), [fetchProperties, createListing, updateListing]);
};
