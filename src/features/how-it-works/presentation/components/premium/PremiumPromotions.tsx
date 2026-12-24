import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { PromotionWeeklyPrice } from '@/src/features/pricing';
import CheckIcon from '../CheckIcon';

/** Premium features: the listing promotions compared and featured agencies. */
const PremiumPromotions: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* Listing Promotions Comparison */}
      <div className="mb-12">
        <h3 className="text-2xl font-bold text-neutral-800 mb-2">{t('howItWorks:listingPromotions.title')}</h3>
        <p className="text-neutral-600 mb-8">{t('howItWorks:listingPromotions.subtitle')}</p>
        <div className="grid md:grid-cols-4 gap-4">
          {/* Standard */}
          <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-6">
            <h4 className="font-semibold text-neutral-800 mb-4">{t('howItWorks:listingPromotions.comparison.standard.title')}</h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              {['position', 'visibility', 'views'].map((feature) => (
                <li key={feature}>• {t(`howItWorks:listingPromotions.comparison.standard.features.${feature}`)}</li>
              ))}
            </ul>
          </div>
          {/* Highlight */}
          <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-6">
            <h4 className="font-semibold text-blue-800 mb-2">{t('howItWorks:listingPromotions.comparison.highlight.title')}</h4>
            <PromotionWeeklyPrice tier="highlight" className="text-blue-600 text-sm font-medium mb-4" />
            <ul className="space-y-2 text-sm text-neutral-600">
              {['border', 'position', 'views', 'badge'].map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <CheckIcon className="w-4 h-4 text-blue-500" />
                  {t(`howItWorks:listingPromotions.comparison.highlight.features.${feature}`)}
                </li>
              ))}
            </ul>
          </div>
          {/* Featured */}
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 ring-2 ring-amber-200">
            <h4 className="font-semibold text-amber-800 mb-2">{t('howItWorks:listingPromotions.comparison.featured.title')}</h4>
            <PromotionWeeklyPrice tier="featured" className="text-amber-600 text-sm font-medium mb-4" />
            <ul className="space-y-2 text-sm text-neutral-600">
              {['border', 'position', 'views', 'badge', 'homepage'].map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <CheckIcon className="w-4 h-4 text-amber-500" />
                  {t(`howItWorks:listingPromotions.comparison.featured.features.${feature}`)}
                </li>
              ))}
            </ul>
          </div>
          {/* Premium */}
          <div className="bg-orange-500 rounded-2xl p-6 text-white relative">
                              <h4 className="font-semibold mb-2">{t('howItWorks:listingPromotions.comparison.premium.title')}</h4>
            <PromotionWeeklyPrice tier="premium" className="text-orange-100 text-sm font-medium mb-4" />
            <ul className="space-y-2 text-sm">
              {['border', 'position', 'views', 'badge', 'homepage'].map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <CheckIcon className="w-4 h-4 text-orange-200" />
                  {t(`howItWorks:listingPromotions.comparison.premium.features.${feature}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
        {/* Benefits */}
        <div className="mt-8 grid md:grid-cols-4 gap-6">
          {([
            ['faster', 'flame'],
            ['visibility', 'search'],
            ['standOut', 'star'],
            ['analytics', 'chart'],
          ] as [string, SoftIconName][]).map(([benefit, icon]) => (
            <div key={benefit} className="text-center">
              <SoftIcon name={icon} className="block w-12 h-12 mx-auto mb-3" />
              <h4 className="font-semibold text-neutral-800 mb-1">{t(`howItWorks:listingPromotions.benefits.${benefit}.title`)}</h4>
              <p className="text-sm text-neutral-600">{t(`howItWorks:listingPromotions.benefits.${benefit}.desc`)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Featured Agencies */}
      <div className="bg-primary rounded-2xl p-8 md:p-12 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative">
          <h3 className="text-2xl font-bold mb-2">{t('howItWorks:featuredAgencies.title')}</h3>
          <p className="text-purple-200 mb-8">{t('howItWorks:featuredAgencies.subtitle')}</p>
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {['visibility', 'badge', 'priority', 'leads', 'branding', 'analytics'].map((benefit) => (
              <div key={benefit} className="bg-white/10 backdrop-blur rounded-xl p-5">
                <h4 className="font-semibold mb-2">{t(`howItWorks:featuredAgencies.benefits.${benefit}.title`)}</h4>
                <p className="text-sm text-purple-200">{t(`howItWorks:featuredAgencies.benefits.${benefit}.desc`)}</p>
              </div>
            ))}
          </div>
          {/* Stats */}
          <div className="bg-white/20 rounded-2xl p-6">
            <h4 className="font-semibold mb-4">{t('howItWorks:featuredAgencies.stats.title')}</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {['views', 'inquiries', 'trust', 'retention'].map((stat) => (
                <div key={stat} className="text-center">
                  <p className="text-2xl font-bold text-white">{t(`howItWorks:featuredAgencies.stats.${stat}`)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PremiumPromotions;
