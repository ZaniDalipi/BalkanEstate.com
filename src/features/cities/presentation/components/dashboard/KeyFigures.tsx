import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatPrice } from '@/src/shared/utils/currency';
import { changeColor, changeIcon, signed, type CityFigures } from '../../../domain/cityMetrics';
import type { OfficialPrice } from '../../hooks/useCityDashboard';
import PriceCard from './PriceCard';

interface Props {
  city: CityMarketData;
  figures: CityFigures;
  official: OfficialPrice;
}

/** Price per m², median price, year-on-year growth and rental yield, then the official strip. */
const KeyFigures: React.FC<Props> = ({ city, figures, official }) => {
  const { t } = useTranslation(['exploreCities']);
  const { yoyGrowth } = figures;

  return (
    <>
      <p className="mb-4 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-xs sm:text-sm text-violet-900">
        {t('dashboard.estimatesNotice', 'Price per m² is taken from official or research sources where a source link is shown, or from live listings. Growth, demand, rental-yield and investment figures on this page are AI-generated estimates, not official statistics.')}
      </p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <PriceCard city={city} avgPrice={figures.avgPrice} official={official} />

        <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-2">
            <SoftIcon name="chart" className="w-8 h-8 flex-shrink-0" />
            <span className="text-xs font-medium text-neutral-500">{t('cityCard.medianPrice')}</span>
          </div>
          <span className="text-2xl sm:text-3xl font-bold text-primary">{formatPrice(figures.medianPrice, city.countryCode)}</span>
        </div>

        <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-2">
            <SoftIcon name={changeIcon(yoyGrowth)} className="w-8 h-8 flex-shrink-0" />
            <span className="text-xs font-medium text-neutral-500">{t('cityCard.yoyGrowth')}</span>
          </div>
          <span className={`text-2xl sm:text-3xl font-bold ${changeColor(yoyGrowth)}`}>{signed(yoyGrowth)}%</span>
          {official.yoy !== null && (
            <div className="mt-1.5 flex items-center gap-1 text-[10px]">
              <SoftIcon name="shield" className="w-4 h-4 flex-shrink-0" />
              <span className="text-blue-600 font-semibold">BIS: {signed(official.yoy)}%</span>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-medium text-neutral-500">{t('cityCard.rentalYield')}</span>
          </div>
          <span className="text-2xl sm:text-3xl font-bold text-blue-600">{figures.rentalYield}%</span>
        </div>
      </div>

      <p className="text-[10px] text-blue-500 mb-3 flex items-center gap-1">
        <SoftIcon name="shield" className="w-4 h-4 flex-shrink-0" />
        {t('exploreCities:ui.cityDashboard.pricesAnchoredToOfficialGovernment', 'Prices anchored to official government data — tap')} <span className="font-bold">{t('exploreCities:ui.cityDashboard.official', 'Official')}</span> {t('exploreCities:ui.cityDashboard.onThePriceCardTo', 'on the price card to see the BIS index.')}
      </p>

      {official.available && <OfficialReferenceStrip country={city.country} official={official} />}
    </>
  );
};

/** The latest BIS price and its year-on-year change, shown when BIS covers the country. */
const OfficialReferenceStrip: React.FC<{ country: string; official: OfficialPrice }> = ({ country, official }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-xl">
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <SoftIcon name="shield" className="w-5 h-5 flex-shrink-0" />
        <span className="text-xs font-bold text-blue-800 uppercase tracking-wide">{t('exploreCities:ui.cityDashboard.officialReference', 'Official Reference')}</span>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="font-bold text-blue-900">€{(official.latestPrice ?? 0).toLocaleString()}/m²</span>
        {official.yoy !== null && (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${official.yoy >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {official.yoy >= 0 ? '+' : ''}{official.yoy}{t('exploreCities:ui.cityDashboard.yoy', '% YoY')}
          </span>
        )}
      </div>
      <span className="text-[10px] text-blue-600 flex-shrink-0">{t('exploreCities:ui.cityDashboard.bisResidentialPropertyPriceIndex2', 'BIS Residential Property Price Index ·')} {country}</span>
      {official.sourceUrl && (
        <a
          href={official.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto text-[10px] text-blue-600 hover:underline font-semibold flex-shrink-0"
        >
          {t('exploreCities:ui.cityDashboard.viewSource', 'View source ↗')}
        </a>
      )}
    </div>
  );
};

export default KeyFigures;
