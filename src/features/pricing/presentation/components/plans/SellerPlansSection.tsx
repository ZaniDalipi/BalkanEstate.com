import React from 'react';
import EnterprisePlanCard from './EnterprisePlanCard';
import ProPlanCard from './ProPlanCard';
import { PRO_MONTHLY_STYLE, PRO_YEARLY_STYLE } from './proPlanStyles';
import type { Product } from '../../../domain/pricingTypes';
import type { PricingT } from '../shared/pricingT';

interface SellerPlansSectionProps {
  t: PricingT;
  proYearlyProduct: Product | undefined;
  proMonthlyProduct: Product | undefined;
  enterpriseProduct: Product | undefined;
  onPlanSelection: (product: Product) => void;
  isActivePlan: (productId: string) => boolean;
  isPlanDisabled: (productId: string) => boolean;
  /** Percentage off won in the discount game; shown on the Pro plans */
  discountPercent?: number;
}

/** The "For Sellers" tab: Pro Yearly, Pro Monthly and Enterprise. */
const SellerPlansSection: React.FC<SellerPlansSectionProps> = ({
  t, proYearlyProduct: yearly, proMonthlyProduct: monthly, enterpriseProduct, onPlanSelection, isActivePlan, isPlanDisabled, discountPercent = 0,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto items-stretch">
    {yearly && (
      <ProPlanCard
        t={t}
        product={yearly}
        style={PRO_YEARLY_STYLE}
        period="/year"
        periodLabel={t('pricing:billing.perYear', '/year')}
        listingsLabel={t('pricing:metrics.listingsMonth', 'Listings/Month')}
        discountPercent={isActivePlan(yearly.productId) ? 0 : discountPercent}
        isActive={isActivePlan(yearly.productId)}
        isDisabled={isPlanDisabled(yearly.productId)}
        onSelect={onPlanSelection}
        badge={
          <div className="absolute -top-0 left-1/2 -translate-x-1/2 z-20">
            <span className="inline-flex items-center gap-1.5 bg-red-500 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg whitespace-nowrap">
              {t('pricing:badges.mostPopular', 'MOST POPULAR')}
            </span>
          </div>
        }
        note={monthly && monthly.price > 0 && (
          <p className="mt-2 text-sm text-emerald-600 font-medium">
            {t('pricing:plans.proYearly.saveVsMonthlyDynamic', 'Save {{percent}}% vs monthly', {
              percent: Math.round(((monthly.price * 12 - yearly.price) / (monthly.price * 12)) * 100),
            })}
          </p>
        )}
      />
    )}
    {monthly && (
      <ProPlanCard
        t={t}
        product={monthly}
        style={PRO_MONTHLY_STYLE}
        period="/month"
        periodLabel={t('pricing:billing.perMonth', '/month')}
        listingsLabel={t('pricing:metrics.listingsMonth', 'Listings/Month')}
        discountPercent={isActivePlan(monthly.productId) ? 0 : discountPercent}
        isActive={isActivePlan(monthly.productId)}
        isDisabled={isPlanDisabled(monthly.productId)}
        onSelect={onPlanSelection}
      />
    )}
    {enterpriseProduct && (
      <EnterprisePlanCard
        t={t}
        enterpriseProduct={enterpriseProduct}
        onPlanSelection={onPlanSelection}
        isActivePlan={isActivePlan}
        isPlanDisabled={isPlanDisabled}
        className="order-3 lg:order-3"
        delay={200}
      />
    )}
  </div>
);

export default SellerPlansSection;
