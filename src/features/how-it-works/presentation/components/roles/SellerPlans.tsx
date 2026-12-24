import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { useHowItWorksPrices } from '@/src/shared/query/hooks';
import { featureText } from '../../../domain/featureText';
import CheckIcon from '../CheckIcon';

/** For sellers: the value proposition and the free and Pro plans. */
const SellerPlans: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  const { prices } = useHowItWorksPrices();
  return (
    <>
      <div className="text-center mb-12">
        <SoftIcon name="home" className="inline-block w-16 h-16 mb-4" />
        <h2 className="text-3xl font-bold text-neutral-800 mb-3">{t('howItWorks:sellers.title')}</h2>
        <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
          {t('howItWorks:sellers.subtitle')}
        </p>
      </div>

      {/* Seller Plans */}
      <div className="grid md:grid-cols-2 gap-8 mb-12">
        {/* Free Plan */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-8 hover:shadow-lg transition-shadow">
          <span className="text-green-600 font-medium text-sm">{t('howItWorks:sellers.freePlan.title')}</span>
          <div className="flex items-baseline gap-2 mt-2 mb-6">
            <span className="text-4xl font-bold text-neutral-800">€{prices.sellerFree.price ?? 0}</span>
            <span className="text-neutral-500">/month</span>
          </div>
          <p className="text-neutral-600 mb-6">
            {t('howItWorks:sellers.freePlan.tagline')}
          </p>
          <ul className="space-y-3 mb-6">
            {(prices.sellerFree.features || [
              t('howItWorks:sellers.freePlan.features.listings'),
              t('howItWorks:sellers.freePlan.features.searches'),
              t('howItWorks:sellers.freePlan.features.ai'),
              t('howItWorks:sellers.freePlan.features.photos'),
              t('howItWorks:sellers.freePlan.features.messaging'),
              t('howItWorks:sellers.freePlan.features.analytics'),
            ]).map((feature: unknown, idx: number) => (
              <li key={idx} className="flex items-center gap-2 text-sm text-neutral-600">
                <CheckIcon className="w-5 h-5 text-green-500" />
                {featureText(feature, prices.sellerFree.product)}
              </li>
            ))}
          </ul>
        </div>

        {/* Pro Plan */}
        <div className="bg-green-500 rounded-2xl p-8 text-white relative overflow-hidden">
          <div className="absolute top-4 right-4 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full">
            {t('howItWorks:sellers.proPlan.popular')}
          </div>
          <span className="text-green-200 font-medium text-sm">{t('howItWorks:sellers.proPlan.title')}</span>
          <div className="mt-2 mb-6">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">€{prices.sellerPro.monthlyPrice ?? t('howItWorks:sellers.proPlan.price').replace('€', '')}</span>
              <span className="text-green-200">/{prices.sellerPro.monthlyBillingPeriod || 'month'}</span>
            </div>
            <p className="text-sm text-green-200 mt-1">
              {prices.sellerPro.yearlyPrice
                ? `or €${prices.sellerPro.yearlyPrice}/year (save 33%)`
                : t('howItWorks:sellers.proPlan.yearlyNote')}
            </p>
          </div>
          <p className="text-green-100 mb-6">
            {t('howItWorks:sellers.proPlan.tagline')}
          </p>
          <ul className="space-y-3 mb-6">
            {(prices.sellerPro.monthlyFeatures || [
              t('howItWorks:sellers.proPlan.features.listings'),
              t('howItWorks:sellers.proPlan.features.promotions'),
              t('howItWorks:sellers.proPlan.features.ai'),
              t('howItWorks:sellers.proPlan.features.searches'),
              t('howItWorks:sellers.proPlan.features.analytics'),
              t('howItWorks:sellers.proPlan.features.leads'),
              t('howItWorks:sellers.proPlan.features.support'),
            ]).map((feature: unknown, idx: number) => (
              <li key={idx} className="flex items-center gap-2 text-sm text-green-100">
                <CheckIcon className="w-5 h-5 text-green-200" />
                {featureText(feature, prices.sellerPro.productMonthly)}
              </li>
            ))}
          </ul>
        </div>
      </div>

    </>
  );
};

export default SellerPlans;
