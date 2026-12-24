import { useCallback, useEffect } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import type { User } from '@/src/shared/types/models';
import { getSignedInUser } from '../../../data/subscriptionApi';

/**
 * Reloads the signed-in user into the app state (so counters and the role
 * selector are current), and does so whenever the tab becomes visible again.
 */
export function useUserReload() {
  const { dispatch } = useAppContext();

  const reloadUser = useCallback(async () => {
    try {
      const data = await getSignedInUser<User>();
      dispatch({ type: 'UPDATE_USER', payload: data.user as User });
    } catch {
      // Not critical: the next reload catches up
    }
  }, [dispatch]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && tokenService.getAccessToken()) reloadUser();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reloadUser]);

  return reloadUser;
}
