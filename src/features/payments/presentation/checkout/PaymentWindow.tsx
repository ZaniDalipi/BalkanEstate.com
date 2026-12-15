import React from 'react';
import { PAYMENTS_COMING_SOON } from '../../domain/paymentsLaunch';
import { usePaymentWindow } from './hooks/usePaymentWindow';
import type { PaymentWindowProps } from './paymentWindowProps';
import SubscriptionConflictView from './views/SubscriptionConflictView';
import ActivationErrorView from './views/comingSoon/ActivationErrorView';
import ActivationSuccessView from './views/comingSoon/ActivationSuccessView';
import ComingSoonView from './views/comingSoon/ComingSoonView';
import PollingView from './views/PollingView';
import PaidCheckoutView from './views/paid/PaidCheckoutView';

/**
 * The checkout window for a plan or a one-time purchase. Before payments launch it
 * offers coupons (a 100% code activates the plan for free) and contact with sales;
 * afterwards it opens the provider's checkout in a popup and waits for its confirmation.
 */
const PaymentWindow: React.FC<PaymentWindowProps> = (props) => {
  const m = usePaymentWindow(props);
  if (!props.isOpen) return null;
  if (m.conflict.hasConflict) return <SubscriptionConflictView m={m} />;
  if (PAYMENTS_COMING_SOON) {
    if (m.showError) return <ActivationErrorView m={m} />;
    if (m.showSuccess) return <ActivationSuccessView m={m} />;
    return <ComingSoonView m={m} />;
  }
  if (m.polling.isPolling) return <PollingView m={m} />;
  return <PaidCheckoutView m={m} />;
};

export default PaymentWindow;
