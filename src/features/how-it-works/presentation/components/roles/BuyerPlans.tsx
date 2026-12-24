import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { useHowItWorksPrices } from '@/src/shared/query/hooks';
import { featureText } from '../../../domain/featureText';
import CheckIcon from '../CheckIcon';

/** For buyers: the value proposition and the free and Pro plans. */
const BuyerPlans: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  const { prices } = useHowItWorksPrices();
  return (
    <>
      <div className="text-center mb-12">
        <SoftIcon name="search" className="inline-block w-16 h-16 mb-4" />
        <h2 className="text-3xl font-bold text-neutral-800 mb-3">{t('howItWorks:buyers.title')}</h2>
        <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
          {t('howItWorks:buyers.subtitle')}
        </p>
      </div>

      {/* Buyer Plans */}
      <div className="grid md:grid-cols-2 gap-8 mb-12">
        {/* Free Plan */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-8 hover:shadow-lg transition-shadow">
          <span className="text-blue-600 font-medium text-sm">{t('howItWorks:buyers.freePlan.title')}</span>
          <div className="flex items-baseline gap-2 mt-2 mb-6">
            <span className="text-4xl font-bold text-neutral-800">€{prices.buyerFree.price ?? 0}</span>
            <span className="text-neutral-500">{t('howItWorks:ui.howItWorksPage.forever', 'forever')}</span>
          </div>
          <p className="text-neutral-600 mb-6">
            {t('howItWorks:buyers.freePlan.tagline')}
          </p>
          <ul className="space-y-3 mb-6">
            {(prices.buyerFree.features || [
              t('howItWorks:buyers.freePlan.features.browse'),
              t('howItWorks:buyers.freePlan.features.mapSearch'),
              t('howItWorks:buyers.freePlan.features.favorites'),
              t('howItWorks:buyers.freePlan.features.contact'),
              t('howItWorks:buyers.freePlan.features.insights'),
              t('howItWorks:buyers.freePlan.features.profiles'),
            ]).map((feature: unknown, idx: number) => (
              <li key={idx} className="flex items-center gap-2 text-sm text-neutral-600">
                <CheckIcon className="w-5 h-5 text-blue-500" />
                {featureText(feature, prices.buyerFree.product)}
              </li>
            ))}
          </ul>
        </div>

        {/* Buyer Pro Plan */}
        <div className="bg-primary rounded-2xl p-8 text-white relative overflow-hidden">
          <div className="absolute top-4 right-4 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full">
            {prices.buyerPro.trialPeriodDays ? `${prices.buyerPro.trialPeriodDays}-DAY FREE TRIAL` : t('howItWorks:buyers.proPlan.trial')}
          </div>
          <span className="text-blue-200 font-medium text-sm">{t('howItWorks:buyers.proPlan.title')}</span>
          <div className="flex items-baseline gap-2 mt-2 mb-6">
            <span className="text-4xl font-bold">€{prices.buyerPro.price ?? t('howItWorks:buyers.proPlan.price').replace('€', '')}</span>
            <span className="text-blue-200">/{prices.buyerPro.billingPeriod || 'month'}</span>
          </div>
          <p className="text-blue-100 mb-6">
            {t('howItWorks:buyers.proPlan.tagline')}
          </p>
          <ul className="space-y-3 mb-6">
            {(prices.buyerPro.features || [
              t('howItWorks:buyers.proPlan.features.notifications'),
              t('howItWorks:buyers.proPlan.features.savedSearches'),
              t('howItWorks:buyers.proPlan.features.earlyAccess'),
              t('howItWorks:buyers.proPlan.features.insights'),
              t('howItWorks:buyers.proPlan.features.priceDrops'),
              t('howItWorks:buyers.proPlan.features.calculator'),
              t('howItWorks:buyers.proPlan.features.mortgage'),
              t('howItWorks:buyers.proPlan.features.adFree'),
            ]).map((feature: unknown, idx: number) => (
              <li key={idx} className="flex items-center gap-2 text-sm text-blue-100">
                <CheckIcon className="w-5 h-5 text-blue-200" />
                {featureText(feature, prices.buyerPro.product)}
              </li>
            ))}
          </ul>
        </div>
      </div>

    </>
  );
};

export default BuyerPlans;
