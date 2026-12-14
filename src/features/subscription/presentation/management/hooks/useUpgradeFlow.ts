import { useCallback, useState } from 'react';
import type { PlanInterval } from '@/src/features/payments';
import type { UpgradePrice } from '../../../domain/upgrades';
import type { Plan } from '../../../domain/subscriptionTypes';

export interface PlanForPayment {
  name: string;
  price: number;
  interval: PlanInterval;
  productId: string;
}

interface Deps {
  plans: Record<string, Plan>;
  calculateUpgradePrice: (key: string) => UpgradePrice;
  fetchSubscription: () => Promise<void>;
  setActionError: (message: string | null) => void;
}

/**
 * Upgrading: pick a plan, confirm its pro-rated price, then pay in the checkout
 * window. A payment reloads the subscription and tells the rest of the app.
 */
export function useUpgradeFlow({ plans, calculateUpgradePrice, fetchSubscription, setActionError }: Deps) {
  const [selectedUpgrade, setSelectedUpgrade] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showPaymentWindow, setShowPaymentWindow] = useState(false);
  const [selectedPlanForPayment, setSelectedPlanForPayment] = useState<PlanForPayment | null>(null);

  const handleUpgradeClick = useCallback((planKey: string) => {
    setSelectedUpgrade(planKey);
    setShowUpgradeModal(true);
  }, []);

  const handleConfirmUpgrade = useCallback(() => {
    const plan = selectedUpgrade ? plans[selectedUpgrade] : undefined;
    if (selectedUpgrade && plan) {
      setSelectedPlanForPayment({
        name: plan.name,
        price: calculateUpgradePrice(selectedUpgrade).finalPrice,
        interval: plan.period === 'year' ? 'year' : 'month',
        productId: selectedUpgrade,
      });
      setShowPaymentWindow(true);
    }
    setShowUpgradeModal(false);
  }, [selectedUpgrade, plans, calculateUpgradePrice]);

  const closePaymentWindow = useCallback(() => {
    setShowPaymentWindow(false);
    setSelectedPlanForPayment(null);
  }, []);

  const handlePaymentSuccess = useCallback(() => {
    closePaymentWindow();
    fetchSubscription();
    window.dispatchEvent(new Event('subscriptionUpdated'));
    window.dispatchEvent(new Event('paymentSuccess'));
  }, [closePaymentWindow, fetchSubscription]);

  return {
    selectedUpgrade, showUpgradeModal, setShowUpgradeModal, showPaymentWindow, selectedPlanForPayment,
    handleUpgradeClick, handleConfirmUpgrade, closePaymentWindow, handlePaymentSuccess,
    handlePaymentError: setActionError as (message: string) => void,
  };
}
