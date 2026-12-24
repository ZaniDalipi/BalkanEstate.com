import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

/** For buyers: the features, the search process and the demos. */
const BuyerGuide: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* Features Grid */}
      <h3 className="text-2xl font-bold text-neutral-800 mb-6 text-center">{t('howItWorks:buyers.searchTools.title')}</h3>
      <div className="grid md:grid-cols-3 gap-6 mb-12">
        {[
          {
            icon: 'mapGrid' as SoftIconName,
            title: t('howItWorks:buyers.searchTools.interactiveMap.title'),
            description: t('howItWorks:buyers.searchTools.interactiveMap.desc'),
            color: 'blue',
          },
          {
            icon: 'heart' as SoftIconName,
            title: t('howItWorks:buyers.searchTools.saveFavorites.title'),
            description: t('howItWorks:buyers.searchTools.saveFavorites.desc'),
            color: 'red',
          },
          {
            icon: 'bell' as SoftIconName,
            title: t('howItWorks:buyers.searchTools.savedSearches.title'),
            description: t('howItWorks:buyers.searchTools.savedSearches.desc'),
            color: 'purple',
          },
          {
            icon: 'chat' as SoftIconName,
            title: t('howItWorks:buyers.searchTools.directMessaging.title'),
            description: t('howItWorks:buyers.searchTools.directMessaging.desc'),
            color: 'green',
          },
          {
            icon: 'chart' as SoftIconName,
            title: t('howItWorks:buyers.searchTools.marketInsights.title'),
            description: t('howItWorks:buyers.searchTools.marketInsights.desc'),
            color: 'orange',
          },
          {
            icon: 'user' as SoftIconName,
            title: t('howItWorks:buyers.searchTools.agentProfiles.title'),
            description: t('howItWorks:buyers.searchTools.agentProfiles.desc'),
            color: 'indigo',
          },
        ].map((feature, idx) => {
          return (
            <div key={idx} className="bg-white rounded-2xl border border-neutral-200 p-6 hover:shadow-lg transition-all ">
              <SoftIcon name={feature.icon} className="block w-12 h-12 mb-4" />
              <h3 className="font-semibold text-neutral-800 mb-2">{feature.title}</h3>
              <p className="text-sm text-neutral-600">{feature.description}</p>
            </div>
          );
        })}
      </div>

      {/* Search Process */}
      <div className="bg-blue-50 rounded-2xl p-8">
        <h3 className="text-xl font-bold text-neutral-800 mb-6 text-center">{t('howItWorks:buyers.journey.title')}</h3>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {[
            { step: t('howItWorks:buyers.journey.search.step'), icon: 'search' as SoftIconName, desc: t('howItWorks:buyers.journey.search.desc') },
            { step: t('howItWorks:buyers.journey.save.step'), icon: 'heart' as SoftIconName, desc: t('howItWorks:buyers.journey.save.desc') },
            { step: t('howItWorks:buyers.journey.compare.step'), icon: 'chart' as SoftIconName, desc: t('howItWorks:buyers.journey.compare.desc') },
            { step: t('howItWorks:buyers.journey.contact.step'), icon: 'chat' as SoftIconName, desc: t('howItWorks:buyers.journey.contact.desc') },
            { step: t('howItWorks:buyers.journey.visit.step'), icon: 'home' as SoftIconName, desc: t('howItWorks:buyers.journey.visit.desc') },
          ].map((item, idx) => {
            return (
              <React.Fragment key={item.step}>
                <div className="text-center">
                  <SoftIcon name={item.icon} className="block w-16 h-16 mx-auto mb-2" />
                  <p className="font-semibold text-neutral-800">{item.step}</p>
                  <p className="text-xs text-neutral-500">{item.desc}</p>
                </div>
                {idx < 4 && (
                  <div className="hidden md:block text-blue-300 text-2xl">→</div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* See It In Action - Buyers */}
      <div className="mt-12">
        <h3 className="text-2xl font-bold text-neutral-800 mb-8 text-center">{t('howItWorks:buyers.seeItInAction.title')}</h3>
        <div className="grid md:grid-cols-2 gap-8">
          {/* Map Search Demo */}
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-shadow">
            <div className="aspect-video bg-blue-100 flex items-center justify-center relative">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <SoftIcon name="mapGrid" className="block w-16 h-16 mx-auto mb-2" />
                  <p className="text-blue-400 font-medium">{t('howItWorks:buyers.seeItInAction.mapDemo.title')}</p>
                  <p className="text-blue-300 text-sm">{t('howItWorks:buyers.seeItInAction.mapDemo.coming')}</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              <h4 className="font-semibold text-neutral-800 mb-2">{t('howItWorks:buyers.seeItInAction.mapDemo.heading')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:buyers.seeItInAction.mapDemo.desc')}</p>
            </div>
          </div>

          {/* Save & Compare Demo */}
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-shadow">
            <div className="aspect-video bg-red-100 flex items-center justify-center relative">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-red-400 font-medium">{t('howItWorks:buyers.seeItInAction.saveDemo.title')}</p>
                  <p className="text-red-300 text-sm">{t('howItWorks:buyers.seeItInAction.saveDemo.coming')}</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              <h4 className="font-semibold text-neutral-800 mb-2">{t('howItWorks:buyers.seeItInAction.saveDemo.heading')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:buyers.seeItInAction.saveDemo.desc')}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default BuyerGuide;
