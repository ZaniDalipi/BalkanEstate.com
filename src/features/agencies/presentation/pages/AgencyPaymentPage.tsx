import React, { useEffect } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useDialogs } from '@/src/app/store/dialogsStore';
import Footer from '@/src/shared/components/layout/Footer';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { canSkipAgencyPayment, type PendingAgencyData } from '../../domain/agencyCheckout';
import CheckoutHero from '../components/payment/CheckoutHero';
import CheckoutOrderSummary from '../components/payment/CheckoutOrderSummary';
import CheckoutPlanFeatures from '../components/payment/CheckoutPlanFeatures';
import CheckoutProgress from '../components/payment/CheckoutProgress';
import ConfirmAgencyView from '../components/payment/ConfirmAgencyView';
import { useAgencyCheckout } from '../hooks/payment/useAgencyCheckout';
import { useCheckoutCoupon } from '../hooks/payment/useCheckoutCoupon';
import { useCheckoutPlan } from '../hooks/payment/useCheckoutPlan';

/**
 * The step after the agency form: pay for Enterprise (the agency is created once
 * paid), or with Enterprise already active, confirm and create it at once.
 * Without form answers it sends the user back to the form.
 */
const AgencyPaymentPage: React.FC = () => {
  const { state } = useAppContext();
  const pending = useDialogs((d) => d.pendingAgencyData) as PendingAgencyData | null;
  const plan = useCheckoutPlan();
  const checkout = useAgencyCheckout(pending, plan);
  const coupon = useCheckoutCoupon(plan.productId, plan.price, checkout.setError);
  const goBack = () => navigate(paths.createAgency());

  useEffect(() => {
    if (!pending) navigate(paths.createAgency());
  }, [pending]);

  if (!pending) return null;

  if (canSkipAgencyPayment(state.currentUser)) {
    return (
      <ConfirmAgencyView
        agency={pending}
        error={checkout.error}
        successMessage={checkout.successMessage}
        busy={checkout.busy}
        onBack={goBack}
        onCreate={checkout.createNow}
      />
    );
  }

  // The server works the price out again; this is only what the page shows.
  const finalPrice = coupon.applied?.finalPrice ?? plan.price;
  return (
    <div className="min-h-screen bg-slate-50">
      <CheckoutHero onBack={goBack} />
      <CheckoutProgress />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <CheckoutOrderSummary agency={pending} plan={plan} coupon={coupon} finalPrice={finalPrice} error={checkout.error} />
          <CheckoutPlanFeatures plan={plan} finalPrice={finalPrice} busy={checkout.busy} onPay={() => checkout.pay(coupon.applied?.code, finalPrice)} />
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default AgencyPaymentPage;
