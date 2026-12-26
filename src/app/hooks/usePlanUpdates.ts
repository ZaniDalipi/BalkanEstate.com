import { useEffect, useRef } from 'react';
import type { User } from '@/types';
import { socketService } from '@/services/socketService';
import { apiRequest } from '@/src/shared/api';

/** Left out of the answer when they are empty, so an ended plan has to clear them itself. */
const NO_PLAN: Partial<User> = {
  subscriptionPlan: undefined, subscriptionProductName: undefined, subscriptionStartedAt: undefined, subscriptionExpiresAt: undefined,
};

/** When staff give, change or end the person's plan, the open page takes it over without a reload. */
export const usePlanUpdates = (userId: string | null, onChange: (user: Partial<User>) => void): void => {
  const latest = useRef(onChange);
  latest.current = onChange;

  useEffect(() => {
    if (!userId) return undefined;
    let stopped = false;
    const refresh = async (): Promise<void> => {
      try {
        const { user } = await apiRequest<{ user: Partial<User> }>('/auth/me', { requiresAuth: true, encryptResponse: true });
        if (stopped) return;
        latest.current({ ...NO_PLAN, ...user });
        window.dispatchEvent(new Event('subscriptionUpdated'));
      } catch {
        // The next page load reads the account again
      }
    };
    const unsubscribe = socketService.onUserUpdate((update: { type?: string } | null) => {
      if (update?.type === 'plan-changed') void refresh();
    });
    return () => { stopped = true; unsubscribe(); };
  }, [userId]);
};
