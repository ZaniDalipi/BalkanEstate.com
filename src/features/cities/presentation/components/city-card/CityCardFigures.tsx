import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatPrice } from '@/src/shared/utils/currency';

const toggleClass = (active: boolean, activeText: string) =>
  `text-[9px] font-semibold px-1.5 py-0.5 rounded-full transition-colors ${active ? `bg-white ${activeText} shadow-sm` : 'text-neutral-400 hover:text-neutral-600'}`;

const growthTile = (g: number) =>
  g > 0 ? 'bg-green-50 border border-green-100' : g < 0 ? 'bg-red-50 border border-red-100' : 'bg-neutral-50 border border-neutral-100';
const growthText = (g: number) => (g > 0 ? 'text-green-600' : g < 0 ? 'text-red-600' : 'text-neutral-600');

/** Price per m² (market or listings), median price, growth, yield and days on market. */
const CityCardFigures: React.FC<{ city: CityMarketData }> = ({ city }) => {
  const { t } = useTranslation(['exploreCities']);
  const [showListingPrice, setShowListingPrice] = useState(false);
  const price = showListingPrice && city.listingAvgPricePerSqm ? city.listingAvgPricePerSqm : city.avgPricePerSqm;
  const growth = city.priceGrowthYoY;

  return (
    <>
      <div className="flex items-stretch gap-3 mb-4">
        <div className="flex-1 bg-primary/5 rounded-xl p-3 border border-primary/10">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[11px] font-medium text-neutral-500">{t('exploreCities:ui.cityMarketCard.avgPriceM', 'Avg. Price /m²')}</p>
            {city.listingAvgPricePerSqm && (
              <div className="flex gap-0.5 bg-neutral-100 rounded-full p-0.5">
                <button onClick={e => { e.stopPropagation(); setShowListingPrice(false); }} className={toggleClass(!showListingPrice, 'text-primary')}>
                  {t('exploreCities:ui.cityMarketCard.market', 'Market')}
                </button>
                <button onClick={e => { e.stopPropagation(); setShowListingPrice(true); }} className={toggleClass(showListingPrice, 'text-blue-600')}>
                  {t('exploreCities:ui.cityMarketCard.listings', 'Listings')}
                </button>
              </div>
            )}
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-extrabold text-neutral-900">€{price.toLocaleString()}</span>
            <span className="text-xs font-medium text-neutral-400">/m²</span>
          </div>
          <p className="text-[10px] text-neutral-400 mt-1">
            {showListingPrice ? `${city.listingsCount} active listings` : t('exploreCities:ui.cityMarketCard.marketResearch', 'Market research')}
          </p>
        </div>
        <div className="flex-1 bg-neutral-50 rounded-xl p-3 border border-neutral-100">
          <p className="text-[11px] font-medium text-neutral-500 mb-1">{t('cityCard.medianPrice')}</p>
          <p className="text-lg font-bold text-primary">{formatPrice(city.medianPrice, city.countryCode)}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className={`text-center p-2.5 rounded-xl ${growthTile(growth)}`}>
          <div className="flex items-center justify-center gap-0.5 mb-0.5">
            {growth > 0 ? <SoftIcon name="trendUp" className="w-4 h-4" /> : growth < 0 ? <SoftIcon name="trendDown" className="w-4 h-4" /> : null}
            <span className={`text-base font-bold ${growthText(growth)}`}>{growth > 0 ? '+' : ''}{growth}%</span>
          </div>
          <span className="text-[10px] text-neutral-500 font-medium leading-tight block">{t('cityCard.yoyGrowth')}</span>
        </div>
        <div className="text-center p-2.5 rounded-xl bg-blue-50 border border-blue-100">
          <span className="text-base font-bold text-blue-600 block mb-0.5">{city.rentalYield}%</span>
          <span className="text-[10px] text-neutral-500 font-medium leading-tight block">{t('cityCard.rentalYield')}</span>
        </div>
        <div className="text-center p-2.5 rounded-xl bg-neutral-50 border border-neutral-100">
          <div className="flex items-baseline justify-center gap-0.5 mb-0.5">
            <span className="text-base font-bold text-neutral-700">{city.averageDaysOnMarket}</span>
            <span className="text-[10px] text-neutral-400 font-medium">{t('cityCard.daysUnit')}</span>
          </div>
          <span className="text-[10px] text-neutral-500 font-medium leading-tight block">{t('cityCard.daysOnMarket')}</span>
        </div>
      </div>
    </>
  );
};

export default CityCardFigures;
