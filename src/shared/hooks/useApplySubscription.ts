import { useCallback } from 'react';
import { useAppContext } from '@/context/AppContext';
import type { UserSubscription } from '@/src/shared/types/user.types';

/** The listing counts the server sends back after a listing is published, moved or deleted. */
export type UpdatedSubscription = Partial<UserSubscription>;

/** Merge the server's new listing counts into the signed-in user, so every "x / y listings" is right at once. */
export const useApplySubscription = () => {
  const { state, dispatch } = useAppContext();
  const subscription = state.currentUser?.subscription;

  return useCallback(
    (updated?: UpdatedSubscription | null) => {
      if (!updated) return;
      dispatch({ type: 'UPDATE_USER', payload: { subscription: { ...subscription, ...updated } as UserSubscription } });
    },
    [dispatch, subscription]
  );
};
