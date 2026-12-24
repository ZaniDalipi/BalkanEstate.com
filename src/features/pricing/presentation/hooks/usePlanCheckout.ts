import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { choosePlan, planInterval } from '../../domain/planSelection';
import { activeGameDiscount, gameCodeApplies } from '../../domain/gameDiscount';
import type { PricingTab, Product, SelectedPlan } from '../../domain/pricingTypes';

/**
 * The checkout window: which plan it is open for, choosing a subscription plan (with
 * its rules), and what happens after a payment succeeds or fails.
 */
export function usePlanCheckout(activeTab: PricingTab) {
  const { t } = useTranslation(['pricing', 'common']);
  const { state, dispatch, checkAuthStatus } = useAppContext();
  const [showPaymentWindow, setShowPaymentWindow] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SelectedPlan | null>(null);
  const gameDiscount = activeGameDiscount(state.activeDiscount, new Date());

  const openCheckout = (plan: SelectedPlan) => {
    setSelectedPlan(plan);
    setShowPaymentWindow(true);
  };

  const handlePlanSelection = (product: Product) => {
    const choice = choosePlan(state.isAuthenticated ? state.currentUser : null, product, new Date());
    switch (choice.kind) {
      case 'signIn':
        dispatch({
          type: 'SET_PENDING_SUBSCRIPTION',
          payload: { planName: product.name, planPrice: product.price, planInterval: planInterval(product), modalType: activeTab },
        });
        dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
        return;
      case 'notice': {
        const n = choice.notice;
        dispatch({ type: 'SHOW_ALERT', payload: { type: n.type, title: t(n.titleKey, n.title), message: t(n.messageKey, n.message) } });
        if (n.goTo) navigate(paths.account(n.goTo));
        return;
      }
      case 'enterpriseDialog':
        dispatch({ type: 'TOGGLE_ENTERPRISE_MODAL', payload: true });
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
      dispatch({ type: 'SET_ACTIVE_DISCOUNT', payload: null });
    }
    setSelectedPlan(null);
    // Refresh the user so the buttons reflect the new plan; on failure the next load does.
    try {
      await checkAuthStatus();
    } catch {
      // Non-critical.
    }
    dispatch({
      type: 'SHOW_ALERT',
      payload: {
        type: 'success',
        title: t('pricing:success.title', 'Success!'),
        message: t('pricing:success.subscriptionActivatedWithReceipt', 'Your subscription has been activated. A receipt has been sent to your email.'),
      },
    });
  };

  const handlePaymentError = (error: string) => {
    setShowPaymentWindow(false);
    dispatch({
      type: 'SHOW_ALERT',
      payload: {
        type: 'error',
        title: t('pricing:error.paymentFailed', 'Payment Failed'),
        message: error || t('pricing:error.paymentFailedMessage', 'Something went wrong with your payment. Please try again or contact support.'),
      },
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
