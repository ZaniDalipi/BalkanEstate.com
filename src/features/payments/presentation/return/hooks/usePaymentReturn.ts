import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { useAppContext } from '@/src/app/providers/AppContext';
import { propertyKeys } from '@/src/features/properties';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { trackEcommerce, trackEvent } from '@/src/components/marketing/Analytics';
import { isAgencyPlan, paymentDetailsFrom, readPaymentReturn, type PaymentDetails, type VerifyPaymentResponse } from '../../../domain/paymentReturn';
import { verifyPayment } from '../../../data/paymentApi';
import { clearPendingPayment } from '../../../data/pendingPaymentStorage';
import { useAgencyAfterPayment } from './useAgencyAfterPayment';

const FIRST_REFRESH_MS = 3000;
const SECOND_REFRESH_MS = 10000; // by then the provider's webhook has been handled

const trackPurchase = (result: VerifyPaymentResponse) => {
  const plan = result.subscription?.plan;
  const value = result.amountTotal || 0;
  trackEcommerce.subscribe(plan || 'Unknown Plan', value);
  trackEvent('purchase', {
    transaction_id: result.orderId,
    currency: 'EUR',
    value,
    items: [{ item_id: plan || 'subscription', item_name: plan || 'Subscription', price: value, quantity: 1 }],
    payment_provider: result.provider || 'web',
  });
};

/** The page the provider returns to: verifies the payment and then refreshes what it changed. */
export function usePaymentReturn() {
  const { t } = useTranslation(['payment']);
  const { fetchProperties } = useAppContext();
  const queryClient = useQueryClient();
  const agency = useAgencyAfterPayment();
  const [params] = useState(() => readPaymentReturn(new URLSearchParams(window.location.search)));
  const [isVerifying, setIsVerifying] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);

  /** Listings and promotions change when the webhook lands: refresh them twice. */
  const scheduleDataRefresh = useCallback(() => {
    setTimeout(() => {
      fetchProperties?.();
      queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      queryClient.invalidateQueries({ queryKey: ['promotions'] });
    }, FIRST_REFRESH_MS);
    setTimeout(() => {
      fetchProperties?.();
      queryClient.invalidateQueries({ queryKey: propertyKeys.all, refetchType: 'active' });
      queryClient.invalidateQueries({ queryKey: ['promotions'], refetchType: 'active' });
      queryClient.invalidateQueries({ queryKey: propertyKeys.myListings(), refetchType: 'active' });
    }, SECOND_REFRESH_MS);
  }, [fetchProperties, queryClient]);

  const verify = async (search: URLSearchParams) => {
    try {
      if (!tokenService.getAccessToken()) throw new Error(t('success.loginToVerify'));
      const result = await verifyPayment(search);
      if (!result.success && result.paymentStatus === 'error') throw new Error(result.message || 'Failed to verify payment');
      setPaymentDetails(paymentDetailsFrom(result));
      clearPendingPayment();
      if (result.paymentStatus === 'paid') {
        trackPurchase(result);
        await agency.refreshUser();
        scheduleDataRefresh();
      }
      if (isAgencyPlan(result.subscription?.plan) && agency.hasPendingAgency) await agency.createPendingAgency();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify payment');
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    if (params.sessionId || params.orderId || params.provider) {
      void verify(search);
    } else {
      setError(t('success.noSessionFound'));
      setIsVerifying(false);
    }
    // Verified once, for the address the provider returned to.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { ...params, isVerifying, error, paymentDetails, agency };
}

export type PaymentReturnModel = ReturnType<typeof usePaymentReturn>;
