import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { choosePlan, planInterval } from '../../domain/planSelection';
import { activeGameDiscount, gameCodeApplies } from '../../domain/gameDiscount';
import type { PricingTab, Product, SelectedPlan } from '../../domain/pricingTypes';
import { dialogActions, useDialogs } from '@/src/app/store/dialogsStore';

/**
 * The checkout window: which plan it is open for, choosing a subscription plan (with
 * its rules), and what happens after a payment succeeds or fails.
 */
export function usePlanCheckout(activeTab: PricingTab) {
  const { t } = useTranslation(['pricing', 'common']);
  const { state, checkAuthStatus } = useAppContext();
  const [showPaymentWindow, setShowPaymentWindow] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SelectedPlan | null>(null);
  const activeDiscount = useDialogs((d) => d.activeDiscount);
  const gameDiscount = activeGameDiscount(activeDiscount, new Date());

  const openCheckout = (plan: SelectedPlan) => {
    setSelectedPlan(plan);
    setShowPaymentWindow(true);
  };

  const handlePlanSelection = (product: Product) => {
    const choice = choosePlan(state.isAuthenticated ? state.currentUser : null, product, new Date());
    switch (choice.kind) {
      case 'signIn':
        dialogActions.setPendingSubscription({ planName: product.name, planPrice: product.price, planInterval: planInterval(product), modalType: activeTab });
        dialogActions.openAuth('login');
        return;
      case 'notice': {
        const n = choice.notice;
        dialogActions.showAlert({ type: n.type, title: t(n.titleKey, n.title), message: t(n.messageKey, n.message) });
        if (n.goTo) navigate(paths.account(n.goTo));
        return;
      }
      case 'enterpriseDialog':
        dialogActions.setEnterprise(true);
        return;
      case 'checkout':
        // Opens even while self-service payments are "coming soon": it takes coupons.
        openCheckout(choice.plan);
    }
  };

  const handlePaymentSuccess = async (_paymentIntentId: string) => {
    setShowPaymentWindow(false);
    // A game code is single-use; once a plan is bought it is spent.
    if (selectedPlan && gameCodeApplies(gameDiscount, selectedPlan.productId)) {
      dialogActions.setActiveDiscount(null);
    }
    setSelectedPlan(null);
    // Refresh the user so the buttons reflect the new plan; on failure the next load does.
    try {
      await checkAuthStatus();
    } catch {
      // Non-critical.
    }
    dialogActions.showAlert({
        type: 'success',
        title: t('pricing:success.title', 'Success!'),
        message: t('pricing:success.subscriptionActivatedWithReceipt', 'Your subscription has been activated. A receipt has been sent to your email.'),
      });
  };

  const handlePaymentError = (error: string) => {
    setShowPaymentWindow(false);
    dialogActions.showAlert({
        type: 'error',
        title: t('pricing:error.paymentFailed', 'Payment Failed'),
        message: error || t('pricing:error.paymentFailedMessage', 'Something went wrong with your payment. Please try again or contact support.'),
      });
  };

  return {
    gameDiscount,
    showPaymentWindow,
    setShowPaymentWindow,
    selectedPlan,
    setSelectedPlan,
    openCheckout,
    handlePlanSelection,
    handlePaymentSuccess,
    handlePaymentError,
  };
}
