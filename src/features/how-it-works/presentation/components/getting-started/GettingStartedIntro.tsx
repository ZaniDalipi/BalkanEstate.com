import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

/** Getting started: the value proposition and the overview of the steps. */
const GettingStartedIntro: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* Main Value Prop */}
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-neutral-800 mb-3">{t('howItWorks:gettingStarted.welcome.title')}</h2>
        <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
          {t('howItWorks:gettingStarted.welcome.subtitle')}
        </p>
      </div>

      {/* Quick Navigation Overview */}
      <div className="bg-primary rounded-2xl p-8 md:p-12 text-white mb-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative">
          <h3 className="text-2xl font-bold mb-6 text-center">{t('howItWorks:gettingStarted.mainNavigation.title')}</h3>
          <div className="grid md:grid-cols-5 gap-4">
            {[
              { name: t('howItWorks:gettingStarted.mainNavigation.home.name'), desc: t('howItWorks:gettingStarted.mainNavigation.home.desc'), icon: 'home' as SoftIconName, path: '/' },
              { name: t('howItWorks:gettingStarted.mainNavigation.search.name'), desc: t('howItWorks:gettingStarted.mainNavigation.search.desc'), icon: 'search' as SoftIconName, path: '/search' },
              { name: t('howItWorks:gettingStarted.mainNavigation.agents.name'), desc: t('howItWorks:gettingStarted.mainNavigation.agents.desc'), icon: 'users' as SoftIconName, path: '/agents' },
              { name: t('howItWorks:gettingStarted.mainNavigation.agencies.name'), desc: t('howItWorks:gettingStarted.mainNavigation.agencies.desc'), icon: 'building' as SoftIconName, path: '/agencies' },
              { name: t('howItWorks:gettingStarted.mainNavigation.explore.name'), desc: t('howItWorks:gettingStarted.mainNavigation.explore.desc'), icon: 'mapGrid' as SoftIconName, path: '/explore' },
            ].map((nav) => {
              return (
                <button
                  key={nav.name}
                  onClick={() => navigate(nav.path)}
                  className="bg-white/20 backdrop-blur rounded-xl p-4 text-center hover:bg-white/30 transition-all cursor-pointer"
                >
                  <SoftIcon name={nav.icon} className="block w-9 h-9 mx-auto mb-2" />
                  <h4 className="font-semibold">{nav.name}</h4>
                  <p className="text-xs text-cyan-100 mt-1">{nav.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

    </>
  );
};

export default GettingStartedIntro;
