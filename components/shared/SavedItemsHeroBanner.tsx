import React from 'react';
import { useTranslation } from 'react-i18next';

type TabOption = 'properties' | 'agents' | 'agencies';

interface SavedItemsHeroBannerProps {
  savedPropertiesCount: number;
  savedAgentsCount: number;
  savedAgenciesCount?: number;
  activeTab: TabOption;
  onTabChange: (tab: TabOption) => void;
  groupedCountries?: number;
}

const SavedItemsHeroBanner: React.FC<SavedItemsHeroBannerProps> = ({
  savedPropertiesCount,
  savedAgentsCount,
  savedAgenciesCount = 0,
  activeTab,
  onTabChange,
  groupedCountries = 0
}) => {
  const { t } = useTranslation(['saved']);

  const totalSaved = savedPropertiesCount + savedAgentsCount + savedAgenciesCount;

  return (
    <div className="relative overflow-hidden">
      {/* Dramatic gradient background */}
      <div className="absolute inset-0 bg-slate-900" />


      {/* Grid pattern overlay */}
      <div className="absolute inset-0 opacity-10">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="saved-items-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#saved-items-grid)" />
        </svg>
      </div>



      {/* Main content */}
      <div className="relative z-10 px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 landscape:py-6">
        <div className="max-w-7xl mx-auto">
          {/* Badge */}
          <div className="flex justify-center mb-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20">
              <span className="text-white/90 font-semibold text-sm uppercase tracking-wider">
                {t('saved:favorites.badge')}
              </span>
            </div>
          </div>

          {/* Main heading */}
          <div className="text-center mb-8 sm:mb-10">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4 sm:mb-6 leading-tight landscape:text-3xl">
              {t('saved:favorites.heroTitle')}
              <span className="block mt-2 text-blue-400">
                {t('saved:favorites.heroTitleHighlight')}
              </span>
            </h1>
            <p className="text-base sm:text-lg lg:text-xl text-white/70 max-w-3xl mx-auto leading-relaxed">
              {t('saved:favorites.heroDescription')}
            </p>
          </div>

          {/* Stats row - Glass morphism cards */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:gap-6 max-w-3xl mx-auto mb-8 sm:mb-10">
            <div className="relative group">
              <div className="relative bg-white/10 backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-4 lg:p-6 border border-white/20 text-center hover:bg-white/15 transition-all">
                <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-1">{savedPropertiesCount}</div>
                <div className="text-[10px] sm:text-xs lg:text-sm text-white/60 font-medium uppercase tracking-wide">
                  {t('saved:favorites.stats.properties')}
                </div>
              </div>
            </div>

            <div className="relative group">
              <div className="relative bg-white/10 backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-4 lg:p-6 border border-white/20 text-center hover:bg-white/15 transition-all">
                <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-1">{savedAgentsCount}</div>
                <div className="text-[10px] sm:text-xs lg:text-sm text-white/60 font-medium uppercase tracking-wide">
                  {t('saved:favorites.stats.agents')}
                </div>
              </div>
            </div>

            <div className="relative group">
              <div className="relative bg-white/10 backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-4 lg:p-6 border border-white/20 text-center hover:bg-white/15 transition-all">
                <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-1">{savedAgenciesCount}</div>
                <div className="text-[10px] sm:text-xs lg:text-sm text-white/60 font-medium uppercase tracking-wide">
                  {t('saved:favorites.stats.agencies', 'Agencies')}
                </div>
              </div>
            </div>
          </div>

          {/* Tab controls - Glass morphism */}
          <div className="max-w-xl mx-auto">
            <div className="relative bg-white/10 backdrop-blur-xl rounded-2xl sm:rounded-2xl p-3 sm:p-4 border border-white/20 shadow-2xl">
              <div className="flex gap-1.5 sm:gap-2">
                <button
                  onClick={() => onTabChange('properties')}
                  className={`flex-1 min-w-0 flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-4 py-3 sm:py-4 rounded-xl sm:rounded-2xl text-xs sm:text-base font-bold transition-all duration-300 ${
                    activeTab === 'properties'
                      ? 'bg-white text-slate-900 shadow-lg'
                      : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/20'
                  }`}
                >
                  <span className="truncate">{t('saved:favorites.tabs.properties')}</span>
                  {savedPropertiesCount > 0 && (
                    <span className={`ml-0.5 sm:ml-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs shrink-0 ${
                      activeTab === 'properties' ? 'bg-rose-100 text-rose-600' : 'bg-white/20'
                    }`}>
                      {savedPropertiesCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => onTabChange('agents')}
                  className={`flex-1 min-w-0 flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-4 py-3 sm:py-4 rounded-xl sm:rounded-2xl text-xs sm:text-base font-bold transition-all duration-300 ${
                    activeTab === 'agents'
                      ? 'bg-white text-slate-900 shadow-lg'
                      : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/20'
                  }`}
                >
                  <span className="truncate">{t('saved:favorites.tabs.agents')}</span>
                  {savedAgentsCount > 0 && (
                    <span className={`ml-0.5 sm:ml-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs shrink-0 ${
                      activeTab === 'agents' ? 'bg-pink-100 text-pink-600' : 'bg-white/20'
                    }`}>
                      {savedAgentsCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => onTabChange('agencies')}
                  className={`flex-1 min-w-0 flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-4 py-3 sm:py-4 rounded-xl sm:rounded-2xl text-xs sm:text-base font-bold transition-all duration-300 ${
                    activeTab === 'agencies'
                      ? 'bg-white text-slate-900 shadow-lg'
                      : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/20'
                  }`}
                >
                  <span className="truncate">{t('saved:favorites.tabs.agencies', 'Agencies')}</span>
                  {savedAgenciesCount > 0 && (
                    <span className={`ml-0.5 sm:ml-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs shrink-0 ${
                      activeTab === 'agencies' ? 'bg-fuchsia-100 text-fuchsia-600' : 'bg-white/20'
                    }`}>
                      {savedAgenciesCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Trust badges */}
          <div className="flex flex-wrap justify-center items-center gap-4 sm:gap-8 mt-8 text-white/50 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <span>{t('saved:favorites.badges.quickAccess')}</span>
            </div>
            <span className="hidden sm:inline">&bull;</span>
            <div className="flex items-center gap-2">
              <span>{t('saved:favorites.badges.organized')}</span>
            </div>
            <span className="hidden sm:inline">&bull;</span>
            <div className="flex items-center gap-2">
              <span>{t('saved:favorites.badges.compare')}</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default SavedItemsHeroBanner;
