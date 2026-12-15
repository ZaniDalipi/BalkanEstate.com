import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { CheckoutPlan, PendingAgencyData } from '../../../domain/agencyCheckout';
import type { CheckoutCoupon } from '../../hooks/payment/useCheckoutCoupon';
import CheckoutCouponField from './CheckoutCouponField';

interface Props {
  agency: PendingAgencyData;
  plan: CheckoutPlan;
  coupon: CheckoutCoupon;
  finalPrice: number;
  error: string;
}

/** The agency, the plan, the coupon and the total. */
const CheckoutOrderSummary: React.FC<Props> = ({ agency, plan, coupon, finalPrice, error }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
      <h2 className="text-xl font-bold text-neutral-800 mb-6">
        {t('payment.orderSummary', 'Order Summary')}
      </h2>

      {/* Agency Preview */}
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 mb-6 border border-amber-200">
        <div className="flex items-center gap-3 mb-3">
          <SoftIcon name="building" className="w-12 h-12 flex-shrink-0" />
          <div>
            <h3 className="font-bold text-neutral-800">{agency.name}</h3>
            <p className="text-sm text-neutral-600">{agency.city}, {agency.country}</p>
          </div>
        </div>
      </div>

      {/* Plan Details */}
      <div className="border-t border-neutral-100 pt-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-neutral-600">{plan.name} {t('agencies:ui.agencyPaymentPage.plan', 'Plan')}</span>
          <span className="font-semibold">€{plan.price}/{plan.interval}</span>
        </div>

        {coupon.applied && (
          <div className="flex justify-between items-center mb-2 text-green-600">
            <span className="flex items-center gap-2">
              <SoftIcon name="tag" className="w-5 h-5 flex-shrink-0" />
              {t('agencies:ui.agencyPaymentPage.coupon', 'Coupon (')}{coupon.applied.code})
            </span>
            <span>-{coupon.applied.discount}%</span>
          </div>
        )}

        <div className="flex justify-between items-center pt-4 border-t border-neutral-100 mt-4">
          <span className="font-bold text-lg">{t('payment.total', 'Total')}</span>
          <span className="font-bold text-2xl text-primary">€{finalPrice.toFixed(2)}</span>
        </div>
      </div>

      <CheckoutCouponField coupon={coupon} />

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
          {error}
        </div>
      )}
    </div>
  );
};

export default CheckoutOrderSummary;
