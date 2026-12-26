import { useState, useEffect, useCallback, useRef } from 'react';
import { tokenService } from '@/src/shared/api/tokenService';
import { checkSubscriptionExpiry } from '../../data/expiryCheckApi';
import { clearExpiredDialogCount, readExpiredDialogCount, writeExpiredDialogCount } from '../../data/expiredDialogStorage';
import { daysSince, expiredDialogPhase } from '../../domain/expiryReminders';
import type { ExpiryCheckResult } from '../../domain/subscriptionTypes';

const POLL_INTERVAL_MS = 10 * 60 * 1000;

interface UseSubscriptionExpiryReturn {
  expiryInfo: ExpiryCheckResult | null;
  loading: boolean;
  refetch: () => void;
  /**
   * Which showing of the "expired" dialog is due (1 / 2 / 3), or null. Worked
   * out once, the first time an expired plan is seen, and kept at the App level
   * so remounting the dialogs does not change it.
   */
  expiredPhase: 1 | 2 | 3 | null;
  /** "Maybe later" or "Reactivate Plan" without completing payment. */
  dismissExpiredModal: () => void;
  /** "No thanks" on the last showing: never again. */
  dismissExpiredModalFinal: () => void;
  /** Payment went through: forget the showings. */
  clearExpiredModal: () => void;
}

/** Checks the signed-in user's plan for expiry, now and every 10 minutes. */
export function useSubscriptionExpiry(isAuthenticated: boolean, userId: string): UseSubscriptionExpiryReturn {
  const [expiryInfo, setExpiryInfo] = useState<ExpiryCheckResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [expiredPhase, setExpiredPhase] = useState<1 | 2 | 3 | null>(null);
  const phaseInitialized = useRef(false);
  const fetchingRef = useRef(false);

  const fetchExpiryCheck = useCallback(async () => {
    if (fetchingRef.current) return;
    if (!tokenService.getAccessToken()) return;
    fetchingRef.current = true;
    try {
      const data = await checkSubscriptionExpiry();
      setExpiryInfo(data);
      if (data.isExpired && data.expirationDate && userId && !phaseInitialized.current) {
        phaseInitialized.current = true;
        setExpiredPhase(expiredDialogPhase(readExpiredDialogCount(userId), daysSince(data.expirationDate, Date.now())));
      }
    } catch {
      // Not critical
    } finally {
      fetchingRef.current = false;
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!isAuthenticated) return;
    setLoading(true);
    fetchExpiryCheck();
    const interval = setInterval(fetchExpiryCheck, POLL_INTERVAL_MS);
    // A plan renewed or changed on any page has a new end date
    window.addEventListener('subscriptionUpdated', fetchExpiryCheck);
    return () => {
      clearInterval(interval);
      window.removeEventListener('subscriptionUpdated', fetchExpiryCheck);
    };
  }, [isAuthenticated, fetchExpiryCheck]);

  const dismissExpiredModal = useCallback(() => {
    if (!userId) return;
    writeExpiredDialogCount(userId, readExpiredDialogCount(userId) + 1);
    setExpiredPhase(null);
  }, [userId]);

  const dismissExpiredModalFinal = useCallback(() => {
    if (!userId) return;
    writeExpiredDialogCount(userId, 3);
    setExpiredPhase(null);
  }, [userId]);

  const clearExpiredModal = useCallback(() => {
    if (!userId) return;
    clearExpiredDialogCount(userId);
    setExpiredPhase(null);
  }, [userId]);

  return { expiryInfo, loading, refetch: fetchExpiryCheck, expiredPhase, dismissExpiredModal, dismissExpiredModalFinal, clearExpiredModal };
}
