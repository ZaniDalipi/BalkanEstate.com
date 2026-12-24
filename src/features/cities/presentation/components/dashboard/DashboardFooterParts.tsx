import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { GlobeAltIcon, InformationCircleIcon, MapPinIcon } from '@/src/shared/icons';
import { safeFormatDate } from '../../../domain/cityMetrics';

/** When the AI figures and the official price index were last refreshed, and their sources. */
export const SourcesCard: React.FC<{ city: CityMarketData; bisSourceUrl: string | null; historyUpdated?: string }> = ({
  city, bisSourceUrl, historyUpdated,
}) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="mb-8 p-4 rounded-xl border border-neutral-200 bg-neutral-50">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex items-start gap-3 flex-1">
          <SoftIcon name="lightbulb" className="w-9 h-9 flex-shrink-0" />
          <div>
            <p className="text-xs font-bold text-violet-700 uppercase tracking-wide">{t('exploreCities:ui.cityDashboard.balkanestateAi', 'BalkanEstate AI')}</p>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              {t('aiInsights.lastUpdated', { date: safeFormatDate(city.lastUpdated) })} &bull; {t('aiInsights.dataSource')}
            </p>
          </div>
        </div>
        <div className="hidden sm:block w-px bg-neutral-200 self-stretch" />
        <div className="flex items-start gap-3 flex-1">
          <SoftIcon name="shield" className="w-9 h-9 flex-shrink-0" />
          <div>
            <p className="text-xs font-bold text-blue-700 uppercase tracking-wide">{t('exploreCities:ui.cityDashboard.officialSources', 'Official Sources')}</p>
            <p className="text-[11px] text-neutral-500 mt-0.5 space-x-1">
              {bisSourceUrl
                ? <a href={bisSourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">{t('exploreCities:ui.cityDashboard.bisResidentialPropertyPriceIndex3', 'BIS Residential Property Price Index ↗')}</a>
                : <span>{t('exploreCities:ui.cityDashboard.bisResidentialPropertyPriceIndex', 'BIS Residential Property Price Index')}</span>
              }
              <span>&bull;</span>
              <a href="https://data.worldbank.org/" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">{t('exploreCities:ui.cityDashboard.worldBank2', 'World Bank ↗')}</a>
              <span>&bull;</span>
              <span>{t('exploreCities:ui.cityDashboard.wikimediaCommons2', 'Wikimedia Commons')}</span>
            </p>
            {historyUpdated && (
              <p className="text-[10px] text-neutral-400 mt-0.5">
                {t('exploreCities:ui.cityDashboard.priceIndexRefreshed', 'Price index refreshed')} {safeFormatDate(historyUpdated)}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/** The raw record, in development builds only. */
export const DebugPanel: React.FC<{ city: CityMarketData; healthScore: number }> = ({ city, healthScore }) => {
  const { t } = useTranslation(['exploreCities']);
  const rows: Array<[string, React.ReactNode]> = [
    ['_id', city._id], ['dataSource', city.dataSource], ['displayOrder', city.displayOrder],
    ['featured', String(city.featured)], ['countryCode', city.countryCode], ['marketTrend', city.marketTrend],
    ['lastUpdated', city.lastUpdated], ['healthScore', healthScore],
  ];
  return (
    <div className="mb-8 p-4 bg-neutral-900 rounded-xl border border-neutral-700 text-neutral-300 text-xs font-mono">
      <div className="flex items-center gap-2 mb-3">
        <InformationCircleIcon className="w-4 h-4 text-amber-400" />
        <span className="text-amber-400 font-bold uppercase tracking-wider text-[10px]">{t('dashboard.debugTitle', 'Debug Info (dev only)')}</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {rows.map(([label, value]) => (
          <div key={label}><span className="text-neutral-500">{label}:</span> {value}</div>
        ))}
      </div>
    </div>
  );
};

/** View the city's listings on the map, or go back to every city. */
export const DashboardActions: React.FC<{ cityName: string; onViewListings: () => void; onBack: () => void }> = ({
  cityName, onViewListings, onBack,
}) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
      <button
        onClick={onViewListings}
        className="w-full sm:w-auto px-6 sm:px-8 py-3.5 min-h-[48px] bg-primary text-white rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-primary-dark active:bg-primary-dark/90 transition-colors shadow-lg "
      >
        <MapPinIcon className="w-5 h-5" />
        {t('dashboard.viewListingsInCity', 'View All Listings in {{city}}', { city: cityName })}
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
      <button
        onClick={onBack}
        className="w-full sm:w-auto px-6 sm:px-8 py-3.5 min-h-[48px] bg-white text-neutral-700 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-neutral-50 active:bg-neutral-100 transition-colors border border-neutral-200 shadow-sm"
      >
        <GlobeAltIcon className="w-5 h-5" />
        {t('dashboard.exploreMoreCities', 'Explore More Cities')}
      </button>
    </div>
  );
};
