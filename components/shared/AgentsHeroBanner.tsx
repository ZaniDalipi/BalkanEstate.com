import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  MagnifyingGlassIcon
} from '@/constants';

import HeroSearchTabs, { type HeroSearchTab } from './HeroSearchTabs';
import HeroStat from './HeroStat';
import { AGENT_QUICK_SEARCHES, type AgentQuickSearch, type AgentSearchField as SearchTab } from '@/src/features/agents/domain/agentSearch';

interface AgentsHeroBannerProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  /** Searches at once, without the typing pause. */
  onSearch: () => void;
  onClearSearch: () => void;
  onQuickSearch: (quick: AgentQuickSearch) => void;
  searchTab: SearchTab;
  onSearchTabChange: (tab: SearchTab) => void;
  totalAgents?: number;
  totalAgencies?: number;
  totalProperties?: number;
}

const AgentsHeroBanner: React.FC<AgentsHeroBannerProps> = ({
  searchQuery,
  onSearchChange,
  onSearch,
  onClearSearch,
  onQuickSearch,
  searchTab,
  onSearchTabChange,
  totalAgents,
  totalAgencies,
  totalProperties
}) => {
  const { t } = useTranslation(['agents']);

  const searchTabs: HeroSearchTab<SearchTab>[] = [
    { id: 'all', label: t('search.tabs.all'), icon: 'search' },
    { id: 'name', label: t('search.tabs.name'), icon: 'users' },
    { id: 'location', label: t('search.tabs.location'), icon: 'pin' },
    { id: 'specialization', label: t('search.tabs.specialization'), icon: 'star' },
  ];

  const getPlaceholder = () => {
    switch (searchTab) {
      case 'name': return t('search.placeholders.name');
      case 'location': return t('search.placeholders.location');
      case 'specialization': return t('search.placeholders.specialization');
      default: return t('search.placeholders.all');
    }
  };

  return (
    <div className="relative overflow-hidden">
      {/* Dramatic gradient background - Same as agencies */}
      <div className="absolute inset-0 bg-blue-900" />





      {/* Main content */}
      <div className="relative z-10 px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 landscape:py-6">
        <div className="max-w-7xl mx-auto">
          {/* Main heading */}
          <div className="text-center mb-8 sm:mb-10">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4 sm:mb-6 leading-tight landscape:text-3xl">
              {t('hero.title')}
              <span className="block mt-2 text-blue-400">
                {t('hero.titleHighlight')}
              </span>
            </h1>
            <p className="text-base sm:text-lg lg:text-xl text-white/70 max-w-3xl mx-auto leading-relaxed">
              {t('hero.subtitle')}
            </p>
          </div>

          {/* Stats row - Glass morphism cards */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:gap-6 max-w-3xl mx-auto mb-8 sm:mb-10">
            <HeroStat tone="emerald" value={totalAgents} label={t('stats.verifiedAgents')} />
            <HeroStat tone="blue" value={totalAgencies} label={t('stats.professionalAgencies')} />
            <HeroStat tone="violet" value={totalProperties} label={t('agencies.listedProperties')} />
          </div>

          {/* Search box - Glass morphism */}
          <div className="max-w-2xl mx-auto">
            <div className="relative bg-white/10 backdrop-blur-md rounded-2xl sm:rounded-2xl p-4 sm:p-6 border border-white/20 shadow-lg">
              <div className="text-center mb-4">
                <h2 className="text-lg sm:text-xl font-bold text-white mb-1">
                  {t('search.title')}
                </h2>
                <p className="text-white/60 text-xs sm:text-sm">
                  {totalAgents === undefined ? '\u00a0' : t('search.subtitle', { count: totalAgents })}
                </p>
              </div>

              <HeroSearchTabs tabs={searchTabs} active={searchTab} onChange={onSearchTabChange} label={t('search.title')} />

              {/* Search input */}
              <div className="relative mb-4">
                <div className="absolute inset-y-0 left-3 sm:left-4 flex items-center pointer-events-none">
                  <MagnifyingGlassIcon className={`w-5 h-5 transition-colors ${searchQuery ? 'text-primary' : 'text-white/50'}`} />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && onSearch()}
                  aria-label={getPlaceholder()}
                  placeholder={getPlaceholder()}
                  className="w-full pl-10 sm:pl-12 pr-10 py-3 sm:py-4 bg-white/10 border border-white/20 rounded-xl sm:rounded-2xl text-white placeholder-white/40 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all text-sm sm:text-base"
                />
                {searchQuery && (
                  <button
                    onClick={onClearSearch}
                    aria-label={t('search.clearSearch')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <span className="text-white/50 hover:text-white text-sm">✕</span>
                  </button>
                )}
              </div>

              {/* Quick searches */}
              {!searchQuery && (
                <div className="text-center">
                  <p className="text-white/50 text-xs mb-2">{t('search.popularSearches')}</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {AGENT_QUICK_SEARCHES[searchTab].map((quick) => (
                      <button
                        key={quick.label}
                        onClick={() => onQuickSearch(quick)}
                        className="px-3 py-1.5 text-xs bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/30 text-white/70 hover:text-white rounded-lg transition-all"
                      >
                        {t(`search.quickSearch.${quick.label}`)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Trust badges */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-8 sm:mt-10">
            <div className="flex items-center gap-2 text-white/50">
              <span className="text-xs sm:text-sm font-medium">{t('badges.verifiedAgents')}</span>
            </div>
            <div className="hidden sm:block w-1 h-1 bg-white/30 rounded-full" />
            <div className="flex items-center gap-2 text-white/50">
              <span className="text-xs sm:text-sm font-medium">{t('badges.topRated')}</span>
            </div>
            <div className="hidden sm:block w-1 h-1 bg-white/30 rounded-full" />
            <div className="flex items-center gap-2 text-white/50">
              <span className="text-xs sm:text-sm font-medium">{t('badges.premiumSupport')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom wave decoration */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg className="w-full h-12 sm:h-16 lg:h-20" viewBox="0 0 1440 80" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
          <path d="M0 80L60 74.7C120 69 240 59 360 53.3C480 48 600 48 720 53.3C840 59 960 69 1080 69.3C1200 69 1320 59 1380 53.3L1440 48V80H1380C1320 80 1200 80 1080 80C960 80 840 80 720 80C600 80 480 80 360 80C240 80 120 80 60 80H0Z" fill="white" fillOpacity="0.05"/>
          <path d="M0 80L60 77.3C120 75 240 69 360 64C480 59 600 53 720 53.3C840 53 960 59 1080 61.3C1200 64 1320 64 1380 64L1440 64V80H1380C1320 80 1200 80 1080 80C960 80 840 80 720 80C600 80 480 80 360 80C240 80 120 80 60 80H0Z" fill="#f9fafb"/>
        </svg>
      </div>

      {/* CSS for animations */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
        }
      `}</style>
    </div>
  );
};

export default AgentsHeroBanner;
