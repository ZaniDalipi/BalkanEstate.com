import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PricingT } from '../shared/pricingT';

/** Scroll up to the plans (falls back to the top of the page). */
function scrollToPlans() {
  const plansSection = document.getElementById('plans-section');
  if (plansSection) {
    plansSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** "Have a coupon?": points back up to the plans, where the checkout takes it. */
const CouponBanner: React.FC<{ t: PricingT }> = ({ t }) => (
  <div className="max-w-lg mx-auto mb-8">
    <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6">
      <div className="flex items-center justify-center gap-2 mb-2">
        <SoftIcon name="ticket" className="w-7 h-7" />
        <h3 className="text-lg font-bold text-gray-900">
          {t('pricing:coupon.title', 'Do you have a coupon from the seller?')}
        </h3>
      </div>
      <p className="text-sm text-gray-600 mb-4">
        {t('pricing:coupon.description', 'Select any plan above and use your coupon code to activate your subscription instantly.')}
      </p>
      <button
        onClick={scrollToPlans}
        className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-all shadow-md hover:shadow-lg"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l7.5-7.5 7.5 7.5m-15 6l7.5-7.5 7.5 7.5" />
        </svg>
        {t('pricing:coupon.selectPlan', 'Select a plan to use your coupon')}
      </button>
    </div>
  </div>
);

export default CouponBanner;
