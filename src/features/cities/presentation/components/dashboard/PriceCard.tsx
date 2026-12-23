import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import type { OfficialPrice } from '../../hooks/useCityDashboard';

type PriceSeries = 'ai' | 'listings' | 'official';

const toggleClass = (active: boolean, activeText: string) =>
  `text-[9px] font-semibold px-1.5 py-0.5 rounded-full transition-colors ${active ? `bg-white ${activeText} shadow-sm` : 'text-neutral-400 hover:text-neutral-600'}`;

/** Average price per m², switchable between the AI estimate, live listings and the BIS figure. */
const PriceCard: React.FC<{ city: CityMarketData; avgPrice: number; official: OfficialPrice }> = ({ city, avgPrice, official }) => {
  const { t } = useTranslation(['exploreCities']);
  const [series, setSeries] = useState<PriceSeries>('ai');
  const showOfficial = series === 'official';
  const showListings = series === 'listings';

  const price = showOfficial && official.latestPrice
    ? official.latestPrice
    : showListings && city.listingAvgPricePerSqm
      ? city.listingAvgPricePerSqm
      : avgPrice;

  return (
    <div className={`bg-white rounded-xl shadow-md p-4 sm:p-5 border transition-colors ${showOfficial ? 'border-blue-200' : 'border-neutral-100'}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <SoftIcon name="home" className="w-8 h-8 flex-shrink-0" />
          <span className="text-xs font-medium text-neutral-500">{t('exploreCities:ui.cityDashboard.avgPriceM', 'Avg. Price /m²')}</span>
        </div>
        <div className="flex gap-0.5 bg-neutral-100 rounded-full p-0.5">
          <button onClick={() => setSeries('ai')} className={toggleClass(series === 'ai', 'text-violet-600')}>AI</button>
          {city.listingAvgPricePerSqm && (
            <button onClick={() => setSeries('listings')} className={toggleClass(showListings, 'text-primary')}>
              {t('exploreCities:ui.cityDashboard.listings', 'Listings')}
            </button>
          )}
          {official.available && (
            <button onClick={() => setSeries('official')} className={toggleClass(showOfficial, 'text-blue-600')}>
              {t('exploreCities:ui.cityDashboard.official', 'Official')}
            </button>
          )}
        </div>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl sm:text-3xl font-bold text-neutral-900">€{price.toLocaleString()}</span>
        <span className="text-sm text-neutral-400">/m²</span>
      </div>
      <p className="text-[10px] mt-1">
        {showOfficial
          ? <span className="text-blue-500 font-semibold flex items-center gap-1">
              <SoftIcon name="shield" className="w-4 h-4 flex-shrink-0" />
              {t('exploreCities:ui.cityDashboard.bisResidentialPropertyPriceIndex', 'BIS Residential Property Price Index')}
            </span>
          : showListings
          ? <span className="text-neutral-400">{city.listingsCount} {t('exploreCities:ui.cityDashboard.activeListings', 'active listings')}</span>
          : city.officialSourceUrl
            ? <a
                href={city.officialSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:text-blue-700 hover:underline flex items-center gap-1"
                title={city.officialSourceName}
              >
                <SoftIcon name="shield" className="w-4 h-4 flex-shrink-0" />
                {t('exploreCities:ui.cityDashboard.officialData', 'Official data ↗')}
              </a>
            : <span className="text-violet-400">{t('exploreCities:ui.cityDashboard.balkanestateAiEstimate', 'BalkanEstate AI estimate')}</span>
        }
      </p>
    </div>
  );
};

export default PriceCard;
