import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { trackEcommerce, trackEvent } from '@/src/shared/components/marketing/Analytics';
import { checkoutPrice, subscriptionConflict } from '../../../domain/checkout';
import { detectPaymentCountry } from '../../../domain/paymentCountry';
import type { PaymentWindowProps } from '../paymentWindowProps';
import { useCheckoutSubmit } from './useCheckoutSubmit';
import { useDiscountCode } from './useDiscountCode';
import { usePaymentPolling } from './usePaymentPolling';

const PAID_SUCCESS_DELAY_MS = 2000;

/** Everything the checkout window shows and does. */
export function usePaymentWindow(props: PaymentWindowProps) {
  const { isOpen, onClose, planName, planPrice, planInterval, onSuccess, onError, discountPercent = 0, productId, initialDiscountCode } = props;
  const { t } = useTranslation(['payment', 'common']);
  const { state } = useAppContext();
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showCouponInput, setShowCouponInput] = useState(false);

  const code = useDiscountCode({ planName, planInterval, planPrice, productId });
  const { finalPrice, savings } = checkoutPrice(planPrice, discountPercent, code.codeValidation);
  const countryCode = props.userCountry || detectPaymentCountry(state.currentUser?.country, navigator);
  const conflict = subscriptionConflict(state.currentUser, productId, planInterval);

  const fail = (message: string) => {
    setErrorMessage(message);
    setShowError(true);
  };

  const polling = usePaymentPolling({
    onConfirmed: (sessionId, answer) => {
      trackEcommerce.subscribe(planName, finalPrice);
      trackEvent('purchase', {
        currency: 'EUR',
        value: finalPrice,
        items: [{ item_id: productId || 'unknown', item_name: planName, price: finalPrice, quantity: 1 }],
        transaction_id: sessionId,
      });
      setShowSuccess(true);
      setTimeout(() => onSuccess(answer.subscription?.id || sessionId), PAID_SUCCESS_DELAY_MS);
    },
    onTimedOut: () => fail(t('payment:errors.verificationTimeout')),
    onFailed: () => fail(t('payment:errors.paymentNotCompleted', 'The payment was not completed. Nothing was charged for this plan. You can try again.')),
  });

  const submit = useCheckoutSubmit({
    planName, planInterval, productId, finalPrice, countryCode, onSuccess, onError,
    appliedDiscountCode: code.appliedDiscountCode,
    onActivated: () => setShowSuccess(true),
    onFailed: fail,
    onPopupOpened: polling.start,
  });

  // Opening needs a signed-in user; closing forgets what was entered.
  useEffect(() => {
    if (isOpen) {
      if (!state.isAuthenticated || !tokenService.getAccessToken()) {
        onError(t('payment:errors.loginRequired'));
        onClose();
      }
      return;
    }
    setShowSuccess(false);
    setShowError(false);
    setErrorMessage('');
    code.remove();
    setTermsAccepted(false);
    polling.stop();
    // The reset runs when the window opens or closes, not when the helpers change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, state.isAuthenticated, onError, onClose, t]);

  // A code handed in by the caller (e.g. won in the discount game) is checked as the window opens.
  useEffect(() => {
    if (isOpen && initialDiscountCode) {
      code.setDiscountCode(initialDiscountCode);
      void code.validate(initialDiscountCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialDiscountCode]);

  return {
    ...props,
    currentUser: state.currentUser,
    conflict,
    finalPrice,
    savings,
    discountPercent,
    code,
    polling,
    submit,
    showSuccess,
    showError,
    errorMessage,
    dismissError: () => setShowError(false),
    termsAccepted,
    setTermsAccepted,
    showCouponInput,
    toggleCouponInput: () => setShowCouponInput((open) => !open),
  };
}

export type PaymentWindowModel = ReturnType<typeof usePaymentWindow>;
