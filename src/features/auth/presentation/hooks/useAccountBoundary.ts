import { useEffect, useRef } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { clearDeviceTraces } from '../../data/deviceTraces';
import { readLastAccount, writeLastAccount } from '../../data/lastAccount';

/** Drops every answer from the server; what is on screen is asked for again. */
const forgetAnswers = (queryClient: QueryClient): void => {
  void queryClient.cancelQueries();
  queryClient.removeQueries({ type: 'inactive' });
  queryClient.getMutationCache().clear();
  void queryClient.resetQueries({ type: 'active' });
};

/**
 * Nothing of one account stays for the next. Watches who is signed in:
 * - signing out wipes the answers in memory and the traces on this device;
 * - an expired session only wipes what is not on screen, because the same person
 *   usually signs in again to go on;
 * - another account signing in wipes everything the previous one left.
 */
export function useAccountBoundary(accountId: string | null, expired: boolean, queryClient: QueryClient): void {
  const previous = useRef(accountId);

  useEffect(() => {
    const before = previous.current;
    previous.current = accountId;

    if (accountId) {
      const last = before ?? readLastAccount();
      if (last && last !== accountId) {
        clearDeviceTraces();
        forgetAnswers(queryClient);
      }
      writeLastAccount(accountId);
      return;
    }
    if (!before) return;
    if (expired) {
      queryClient.removeQueries({ type: 'inactive' });
      return;
    }
    clearDeviceTraces();
    writeLastAccount(null);
    forgetAnswers(queryClient);
  }, [accountId, expired, queryClient]);
}
