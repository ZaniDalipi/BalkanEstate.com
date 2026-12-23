import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Placeholders shaped like the dashboard while the city loads. */
export const DashboardSkeleton: React.FC = () => (
  <div className="min-h-screen bg-gray-50">
    <div className="max-w-6xl mx-auto p-4 sm:p-8">
      <div className=" space-y-6">
        <div className="h-64 bg-neutral-200 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <div key={i} className="h-32 bg-neutral-200 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map(i => <div key={i} className="h-48 bg-neutral-200 rounded-xl" />)}
        </div>
      </div>
    </div>
  </div>
);

export const CityNotFound: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center p-8">
        <SoftIcon name="globe" className="block w-16 h-16 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-neutral-700 mb-2">
          {t('dashboard.notFound', 'City not found')}
        </h2>
        <p className="text-neutral-500 mb-6">
          {t('dashboard.notFoundMessage', 'We couldn\'t find market data for this city.')}
        </p>
        <button onClick={onBack} className="px-6 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark transition-colors">
          {t('dashboard.backToExplore', 'Back to Explore Cities')}
        </button>
      </div>
    </div>
  );
};

/** A labelled rule between the AI-estimated and the officially sourced sections. */
export const SectionDivider: React.FC<{ kind: 'ai' | 'official' }> = ({ kind }) => {
  const { t } = useTranslation(['exploreCities']);
  const ai = kind === 'ai';
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className={`h-px flex-1 ${ai ? 'bg-violet-100' : 'bg-blue-100'}`} />
      <span className={`text-[10px] font-bold uppercase tracking-wide px-3 py-1 rounded-full flex items-center gap-1.5 ${ai ? 'text-violet-600 bg-violet-50 border border-violet-200' : 'text-blue-600 bg-blue-50 border border-blue-200'}`}>
        <SoftIcon name={ai ? 'lightbulb' : 'shield'} className="w-4 h-4 flex-shrink-0" />
        {ai
          ? t('exploreCities:ui.cityDashboard.balkanestateAiAnalysis', 'BalkanEstate AI Analysis')
          : t('exploreCities:ui.cityDashboard.officialMarketData', 'Official Market Data')}
      </span>
      <div className={`h-px flex-1 ${ai ? 'bg-violet-100' : 'bg-blue-100'}`} />
    </div>
  );
};

/** What is AI-estimated and what comes from official sources. */
export const DataSourcesBanner: React.FC = () => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="flex items-start gap-3 p-4 bg-violet-50 border border-violet-200 rounded-xl">
        <SoftIcon name="lightbulb" className="w-8 h-8 flex-shrink-0" />
        <div>
          <p className="text-xs font-bold text-violet-800 uppercase tracking-wide mb-0.5">{t('exploreCities:ui.cityDashboard.balkanestateAi', 'BalkanEstate AI')}</p>
          <p className="text-[11px] text-violet-600 leading-relaxed">
            {t('exploreCities:ui.cityDashboard.marketScoresDemandIndexRental', 'Market scores, demand index, rental estimates, neighborhood insights, and suburb stats are AI-generated using our regional data model.')}
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
        <SoftIcon name="shield" className="w-8 h-8 flex-shrink-0" />
        <div>
          <p className="text-xs font-bold text-blue-800 uppercase tracking-wide mb-0.5">{t('exploreCities:ui.cityDashboard.officialSources', 'Official Sources')}</p>
          <p className="text-[11px] text-blue-600 leading-relaxed">
            {t('exploreCities:ui.cityDashboard.priceHistoryFrom', 'Price history from')} <span className="font-semibold">BIS</span> {t('exploreCities:ui.cityDashboard.macroeconomicDataFrom', '· Macroeconomic data from')} <span className="font-semibold">{t('exploreCities:ui.cityDashboard.worldBank', 'World Bank')}</span> {t('exploreCities:ui.cityDashboard.photosFrom', '· Photos from')} <span className="font-semibold">{t('exploreCities:ui.cityDashboard.wikimediaCommons2', 'Wikimedia Commons')}</span>.
          </p>
        </div>
      </div>
    </div>
  );
};
