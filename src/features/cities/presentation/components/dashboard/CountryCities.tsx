import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { getCityFallbackGradient } from '@/src/infrastructure/media/mediaConfig';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { cityImageSources } from '../../media/cityImage';
import { countryPriceBars, safeNum } from '../../../domain/cityMetrics';

interface Props {
  city: CityMarketData;
  countryCities: CityMarketData[];
}

/** Price per m² of every city in the country, the current one marked. */
export const CountryComparison: React.FC<Props> = ({ city, countryCities }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-5 sm:p-6 mb-8">
      <h3 className="text-lg font-bold text-neutral-900 mb-2 flex items-center gap-2">
        <SoftIcon name="chart" className="w-6 h-6 flex-shrink-0" />
        {t('dashboard.countryComparison', 'Price Comparison in {{country}}', { country: city.country })}
      </h3>
      <p className="text-sm text-neutral-500 mb-5">{t('dashboard.countryComparisonDesc', 'Average price per m² compared to other cities in {{country}}', { country: city.country })}</p>
      <div className="space-y-3">
        {countryPriceBars(countryCities).map(({ city: c, barWidth }) => {
          const isCurrentCity = c.city === city.city;
          return (
            <div key={c.city} className={`flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg ${isCurrentCity ? 'bg-primary/5 ring-2 ring-primary/20' : 'bg-neutral-50'}`}>
              <span className={`text-xs sm:text-sm font-semibold w-20 sm:w-28 flex-shrink-0 truncate ${isCurrentCity ? 'text-primary' : 'text-neutral-700'}`}>
                {c.city} {isCurrentCity && <span className="text-xs">*</span>}
              </span>
              <div className="flex-1 h-5 sm:h-6 bg-neutral-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${isCurrentCity ? 'bg-primary' : 'bg-gradient-to-r from-neutral-300 to-neutral-400'}`}
                  style={{ width: `${barWidth}%` }}
                />
              </div>
              <span className={`text-xs sm:text-sm font-bold w-20 sm:w-24 text-right flex-shrink-0 ${isCurrentCity ? 'text-primary' : 'text-neutral-700'}`}>
                €{safeNum(c.avgPricePerSqm).toLocaleString()}/m²
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const OtherCityCard: React.FC<{ city: CityMarketData }> = ({ city }) => {
  const { t } = useTranslation(['exploreCities']);
  const sources = cityImageSources({ city: city.city, country: city.country, imageUrl: city.imageUrl }, { width: 400, height: 200 });
  const fallback = getCityFallbackGradient(city.city);
  const trendBadge = city.marketTrend === 'rising'
    ? 'bg-green-500/90 text-white'
    : city.marketTrend === 'declining' ? 'bg-red-500/90 text-white' : 'bg-neutral-500/90 text-white';
  const demandColor = city.demandScore >= 70 ? 'text-green-600' : city.demandScore >= 40 ? 'text-amber-600' : 'text-red-500';

  return (
    <button
      onClick={() => navigate(paths.cityDashboard(city.city, city.country))}
      className="group text-left bg-white rounded-xl shadow-md border border-neutral-100 overflow-hidden hover:shadow-lg hover:border-primary/20 transition-all cursor-pointer"
    >
      <div className="relative h-28 overflow-hidden">
        <img
          src={sources[0]}
          alt={city.city}
          className="w-full h-full object-cover transition-transform duration-300"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const el = e.target as HTMLImageElement;
            const next = Number(el.dataset.sourceIndex ?? '0') + 1;
            el.dataset.sourceIndex = String(next);
            if (sources[next]) {
              el.src = sources[next];
              return;
            }
            el.style.display = 'none';
            if (el.parentElement) el.parentElement.style.background = fallback;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <span className="absolute bottom-2 left-3 text-white font-bold text-base">{city.city}</span>
        <span className={`absolute top-2 right-2 text-xs font-bold px-2 py-0.5 rounded-full ${trendBadge}`}>
          {city.marketTrend === 'rising' ? '+' : ''}{city.priceGrowthYoY}{t('exploreCities:ui.cityDashboard.yoy', '% YoY')}
        </span>
      </div>
      <div className="p-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <span className="text-xs text-neutral-500 block">{t('dashboard.priceLabel', 'Price/m²')}</span>
            <span className="text-sm font-bold text-neutral-900">€{city.avgPricePerSqm.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-xs text-neutral-500 block">{t('cityCard.rentalYield')}</span>
            <span className="text-sm font-bold text-blue-600">{city.rentalYield}%</span>
          </div>
          <div>
            <span className="text-xs text-neutral-500 block">{t('cityCard.demand')}</span>
            <span className={`text-sm font-bold ${demandColor}`}>{city.demandScore}/100</span>
          </div>
        </div>
      </div>
    </button>
  );
};

/** The country's other cities, each linking to its own dashboard. */
export const OtherCities: React.FC<Props> = ({ city, countryCities }) => {
  const { t } = useTranslation(['exploreCities']);
  const others = countryCities.filter((c) => c.city !== city.city);
  if (others.length === 0) return null;
  return (
    <div className="mb-8">
      <h3 className="text-lg font-bold text-neutral-900 mb-4 flex items-center gap-2">
        <SoftIcon name="globe" className="w-6 h-6 flex-shrink-0" />
        {t('dashboard.otherCitiesIn', 'Other Cities in {{country}}', { country: city.country })}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {others.map((other) => <OtherCityCard key={other.city} city={other} />)}
      </div>
    </div>
  );
};
