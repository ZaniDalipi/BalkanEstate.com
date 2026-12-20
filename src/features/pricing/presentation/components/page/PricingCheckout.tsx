import React from 'react';
import PaymentWindow from '@/src/features/payments/PaymentWindow.lazy';
import { gameCodeApplies } from '../../../domain/gameDiscount';
import type { PricingPageState } from '../../hooks/usePricingPage';

/** The checkout window for the chosen plan (a won game code is filled in where it applies). */
const PricingCheckout: React.FC<{ p: PricingPageState }> = ({ p }) => {
  const { selectedPlan, gameDiscount } = p;
  if (!selectedPlan) return null;
  return (
    <PaymentWindow
      isOpen={p.showPaymentWindow}
      onClose={() => {
        p.setShowPaymentWindow(false);
        p.setSelectedPlan(null);
      }}
      planName={selectedPlan.name}
      planPrice={selectedPlan.price}
      planInterval={selectedPlan.interval}
      userRole={p.getUserRole()}
      userEmail={p.state.currentUser?.email}
      userCountry={p.state.currentUser?.country || 'RS'}
      onSuccess={p.handlePaymentSuccess}
      onError={p.handlePaymentError}
      productId={selectedPlan.productId}
      initialDiscountCode={gameDiscount && gameCodeApplies(gameDiscount, selectedPlan.productId) ? gameDiscount.code : undefined}
    />
  );
};

export default PricingCheckout;
