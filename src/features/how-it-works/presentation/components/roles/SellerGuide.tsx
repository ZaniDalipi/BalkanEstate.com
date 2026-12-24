import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { PromotionWeeklyPrice } from '@/src/features/pricing';
import CheckIcon from '../CheckIcon';

/** For sellers: the listing process, promotions and the demos. */
const SellerGuide: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* Listing Process */}
      <div className="bg-green-50 rounded-2xl p-8">
        <h3 className="text-xl font-bold text-neutral-800 mb-6 text-center">{t('howItWorks:sellers.howToList.title')}</h3>
        <div className="grid md:grid-cols-4 gap-6">
          {[
            {
              step: '1',
              title: t('howItWorks:sellers.howToList.step1.title'),
              description: t('howItWorks:sellers.howToList.step1.desc'),
            },
            {
              step: '2',
              title: t('howItWorks:sellers.howToList.step2.title'),
              description: t('howItWorks:sellers.howToList.step2.desc'),
            },
            {
              step: '3',
              title: t('howItWorks:sellers.howToList.step3.title'),
              description: t('howItWorks:sellers.howToList.step3.desc'),
            },
            {
              step: '4',
              title: t('howItWorks:sellers.howToList.step4.title'),
              description: t('howItWorks:sellers.howToList.step4.desc'),
            },
          ].map((item) => (
            <div key={item.step} className="text-center">
              <div className="w-12 h-12 bg-green-500 text-white rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-lg">
                {item.step}
              </div>
              <h4 className="font-semibold text-neutral-800 mb-1">{item.title}</h4>
              <p className="text-sm text-neutral-600">{item.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Promotion Options */}
      <div className="mt-8 bg-white rounded-2xl border border-neutral-200 p-8">
        <h3 className="text-xl font-bold text-neutral-800 mb-6">{t('howItWorks:sellers.promotions.title')}</h3>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              title: t('howItWorks:sellers.promotions.featured.title'),
              tier: 'featured' as const,
              color: 'amber',
              features: [
                t('howItWorks:sellers.promotions.featured.features.border'),
                t('howItWorks:sellers.promotions.featured.features.position'),
                t('howItWorks:sellers.promotions.featured.features.views'),
              ],
            },
            {
              title: t('howItWorks:sellers.promotions.premium.title'),
              tier: 'premium' as const,
              color: 'orange',
              features: [
                t('howItWorks:sellers.promotions.premium.features.badge'),
                t('howItWorks:sellers.promotions.premium.features.position'),
                t('howItWorks:sellers.promotions.premium.features.views'),
              ],
            },
            {
              title: t('howItWorks:sellers.promotions.highlight.title'),
              tier: 'highlight' as const,
              color: 'blue',
              features: [
                t('howItWorks:sellers.promotions.highlight.features.highlight'),
                t('howItWorks:sellers.promotions.highlight.features.position'),
                t('howItWorks:sellers.promotions.highlight.features.views'),
              ],
            },
          ].map((promo) => (
            <div key={promo.title} className="border border-neutral-200 rounded-xl p-5 hover:border-green-300 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-neutral-800">{promo.title}</h4>
              </div>
              <PromotionWeeklyPrice tier={promo.tier} className="text-2xl font-bold text-neutral-800 mb-3" />
              <ul className="space-y-2">
                {promo.features.map((f, idx) => (
                  <li key={idx} className="text-sm text-neutral-600 flex items-center gap-2">
                    <CheckIcon className="w-4 h-4 text-green-500" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* See It In Action - Sellers */}
      <div className="mt-12">
        <h3 className="text-2xl font-bold text-neutral-800 mb-8 text-center">{t('howItWorks:sellers.seeItInAction.title')}</h3>
        <div className="grid md:grid-cols-2 gap-8">
          {/* Create Listing Demo */}
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-shadow">
            <div className="aspect-video bg-green-100 flex items-center justify-center relative">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <SoftIcon name="home" className="block w-16 h-16 mx-auto mb-2" />
                  <p className="text-green-400 font-medium">{t('howItWorks:sellers.seeItInAction.listingDemo.title')}</p>
                  <p className="text-green-300 text-sm">{t('howItWorks:sellers.seeItInAction.listingDemo.coming')}</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              <h4 className="font-semibold text-neutral-800 mb-2">{t('howItWorks:sellers.seeItInAction.listingDemo.heading')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:sellers.seeItInAction.listingDemo.desc')}</p>
            </div>
          </div>

          {/* Analytics Dashboard Demo */}
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-shadow">
            <div className="aspect-video bg-emerald-100 flex items-center justify-center relative">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <SoftIcon name="chart" className="block w-16 h-16 mx-auto mb-2" />
                  <p className="text-emerald-400 font-medium">{t('howItWorks:sellers.seeItInAction.analyticsDemo.title')}</p>
                  <p className="text-emerald-300 text-sm">{t('howItWorks:sellers.seeItInAction.analyticsDemo.coming')}</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              <h4 className="font-semibold text-neutral-800 mb-2">{t('howItWorks:sellers.seeItInAction.analyticsDemo.heading')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:sellers.seeItInAction.analyticsDemo.desc')}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default SellerGuide;
