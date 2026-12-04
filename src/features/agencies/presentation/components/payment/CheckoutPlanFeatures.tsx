import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { CheckoutPlan } from '../../../domain/agencyCheckout';

interface Props {
  plan: CheckoutPlan;
  finalPrice: number;
  busy: boolean;
  onPay: () => void;
}

/** What the plan includes, and the pay button. */
const CheckoutPlanFeatures: React.FC<Props> = ({ plan, finalPrice, busy, onPay }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
      <h2 className="text-xl font-bold text-neutral-800 mb-6 flex items-center gap-2">
        <SoftIcon name="sparkles" className="w-7 h-7 flex-shrink-0" />
        {t('payment.whatsIncluded', "What's Included")}
      </h2>

      <div className="space-y-4">
        {plan.features.map((feature, idx) => (
          <div key={idx} className="flex items-start gap-3">
            <SoftIcon name="check" className="w-6 h-6 flex-shrink-0" />
            <span className="text-neutral-700">{feature}</span>
          </div>
        ))}
      </div>

      {/* Trust badges */}
      <div className="mt-8 pt-6 border-t border-neutral-100">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <SoftIcon name="shield" className="w-6 h-6 flex-shrink-0" />
            <span>{t('payment.securePayment', 'Secure Payment')}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <SoftIcon name="users" className="w-6 h-6 flex-shrink-0" />
            <span>{t('payment.teamSupport', 'Team Support')}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <SoftIcon name="home" className="w-6 h-6 flex-shrink-0" />
            <span>{t('payment.unlimitedProperties', '750 Listings')}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <SoftIcon name="chart" className="w-6 h-6 flex-shrink-0" />
            <span>{t('payment.fullAnalytics', 'Full Analytics')}</span>
          </div>
        </div>
      </div>

      {/* Payment Button */}
      <div className="mt-6">
        <button
          onClick={onPay}
          disabled={busy}
          className="w-full py-4 px-6 rounded-xl font-bold text-lg shadow-lg bg-gradient-to-r from-primary to-primary-dark text-white hover:shadow-xl transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
        >
          {busy ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              <span>{t('payment.processing', 'Processing...')}</span>
            </>
          ) : (
            <>
              <SoftIcon name="creditCard" className="w-6 h-6 flex-shrink-0" />
              <span>{finalPrice === 0 ? t('payment.activateFree', 'Activate Free') : t('payment.payNow', `Pay €${finalPrice.toFixed(2)}/${plan.interval}`)}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default CheckoutPlanFeatures;
