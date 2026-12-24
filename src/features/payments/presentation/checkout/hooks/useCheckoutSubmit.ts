import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { errorStatus, serverMessage } from '@/src/infrastructure/api/apiErrors';
import { trackEcommerce, trackEvent } from '@/src/shared/components/marketing/Analytics';
import { validatePaymentRedirectUrl } from '@/src/shared/utils/security';
import { isFreeCheckout, paymentProductId, sanitizeDiscountCode, type PlanInterval } from '../../../domain/checkout';
import { paymentLanguage } from '../../../domain/paymentCountry';
import { applyFreeSubscription, createCheckoutPayment } from '../../../data/paymentApi';
import { savePendingPayment } from '../../../data/pendingPaymentStorage';

const POPUP_FEATURES = 'width=600,height=800,scrollbars=yes,resizable=yes,toolbar=no,menubar=no,location=no,status=no';
const FREE_SUCCESS_DELAY_MS = 1000;

interface Checkout {
  planName: string;
  planInterval: PlanInterval;
  productId?: string;
  finalPrice: number;
  appliedDiscountCode: string | null;
  countryCode: string;
  onSuccess: (paymentId: string) => void;
  onError: (message: string) => void;
  /** The plan is active (free activation). */
  onActivated: () => void;
  /** Something failed: show the reason. */
  onFailed: (message: string) => void;
  /** The provider's checkout opened in a popup: wait for its confirmation. */
  onPopupOpened: (sessionId: string, provider: string, popup: Window) => void;
}

/** The reason to show for a failed request: the server's, else the fallback; a failure without an answer keeps its own. */
const failureReason = (error: unknown, fallback: string): string =>
  errorStatus(error) === undefined ? (error instanceof Error ? error.message : fallback) : serverMessage(error) || fallback;

/** Pay (or activate for free): creates the payment and opens the provider's checkout. */
export function useCheckoutSubmit(c: Checkout) {
  const { t } = useTranslation(['payment', 'common']);
  const [isProcessing, setIsProcessing] = useState(false);

  const activateFree = async () => {
    let data: { subscriptionId?: string };
    try {
      data = await applyFreeSubscription({
        planName: c.planName,
        planInterval: c.planInterval,
        productId: c.productId,
        discountCode: c.appliedDiscountCode ? sanitizeDiscountCode(c.appliedDiscountCode) : undefined,
      });
    } catch (error) {
      throw new Error(failureReason(error, t('payment:errors.freeSubscriptionFailed')));
    }
    trackEcommerce.subscribe(c.planName, 0);
    trackEvent('free_subscription_applied', { plan_name: c.planName, plan_interval: c.planInterval });
    c.onActivated();
    setTimeout(() => c.onSuccess(data.subscriptionId || 'free_subscription_' + Date.now()), FREE_SUCCESS_DELAY_MS);
  };

  const openProviderCheckout = async () => {
    const productId = paymentProductId(c.productId, c.planName, c.planInterval, Date.now());
    let data;
    try {
      data = await createCheckoutPayment({
        planName: c.planName,
        planInterval: c.planInterval,
        amount: c.finalPrice,
        productId,
        countryCode: c.countryCode,
        language: paymentLanguage(navigator),
        ...(c.appliedDiscountCode ? { discountCode: sanitizeDiscountCode(c.appliedDiscountCode) } : {}),
      });
    } catch (error) {
      throw new Error(failureReason(error, t('payment:errors.sessionCreationFailed')));
    }
    if (!data.paymentUrl) throw new Error(t('payment:errors.noPaymentUrl'));

    await savePendingPayment({
      sessionId: data.sessionId, orderId: data.orderId, provider: data.provider,
      planName: c.planName, planInterval: c.planInterval, productId,
    });
    trackEvent('begin_checkout', {
      currency: 'EUR',
      value: c.finalPrice,
      items: [{ item_id: productId, item_name: c.planName, price: c.finalPrice, quantity: 1 }],
      payment_provider: data.provider,
    });

    const url = validatePaymentRedirectUrl(data.paymentUrl);
    if (!url) throw new Error(t('payment:errors.redirectBlocked'));
    const popup = window.open(url, 'PaymentWindow', POPUP_FEATURES);
    if (!popup) {
      window.location.href = url; // popup blocked: go there in this tab
      return;
    }
    setIsProcessing(false);
    c.onPopupOpened(data.sessionId || data.orderId || '', data.provider ?? 'paysera', popup);
  };

  const pay = async () => {
    setIsProcessing(true);
    try {
      if (!tokenService.getAccessToken()) throw new Error(t('payment:errors.loginRequired'));
      if (isFreeCheckout(c.finalPrice)) await activateFree();
      else await openProviderCheckout();
    } catch (error) {
      const message = error instanceof Error ? error.message : t('payment:errors.paymentFailed');
      c.onFailed(message);
      c.onError(message);
      setIsProcessing(false);
    }
  };

  return { isProcessing, pay };
}
