import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'framer-motion';
import { getFeaturedCities } from '@/src/features/cities/api/cityApi';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { buildMarketInsights, findCityMarket } from '../utils/marketInsights';
import MarketStatsGrid from './MarketStatsGrid';

interface MarketInsightsAnimationProps {
  city?: string;
  country?: string;
  propertyType?: string;
}

const TREND_COLOR = { up: 'text-green-600', down: 'text-red-600', neutral: 'text-blue-600' } as const;

/**
 * Shown while the AI writes the listing: the listing city's real market
 * figures, when we have them, and a few general tips. Nothing is made up:
 * a city without data gets the tips alone.
 */
const MarketInsightsAnimation: React.FC<MarketInsightsAnimationProps> = ({ city }) => {
  const { t } = useTranslation('seller');
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [fading, setFading] = useState(false);

  const { data: cities, isLoading } = useQuery<CityMarketData[]>({
    queryKey: ['featuredCities'],
    queryFn: () => getFeaturedCities(50),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
  const market = useMemo(() => findCityMarket(cities ?? [], city), [cities, city]);
  const insights = useMemo(() => buildMarketInsights(market), [market]);

  useEffect(() => {
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      if (reduceMotion) { setIndex((i) => (i + 1) % insights.length); return; }
      setFading(true);
      fadeTimer = setTimeout(() => { setIndex((i) => (i + 1) % insights.length); setFading(false); }, 300);
    }, 4000);
    return () => { clearInterval(interval); if (fadeTimer) clearTimeout(fadeTimer); };
  }, [insights.length, reduceMotion]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4" aria-busy="true">
        <div className="w-full max-w-2xl bg-blue-50 rounded-2xl shadow-md p-8 border-2 border-white">
          <div className="h-8 bg-blue-200 rounded w-1/3 mb-6 animate-shimmer" />
          <div className="h-6 bg-blue-200 rounded w-2/3 mb-4 animate-shimmer" />
          <div className="h-16 bg-blue-200 rounded w-full animate-shimmer" />
        </div>
      </div>
    );
  }

  const card = insights[index % insights.length];
  const cityName = market?.city ?? '';

  return (
    <div className="flex flex-col items-center justify-center py-8 px-4">
      <div
        className={`w-full max-w-2xl ${card.kind === 'market' ? 'bg-blue-50' : 'bg-green-50'} rounded-2xl shadow-md p-8 border-2 border-white transition-all duration-300 ${fading ? 'scale-95 opacity-50' : 'scale-100 opacity-100'}`}
        aria-live="polite"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <SoftIcon name={card.icon} className="w-12 h-12" />
            <span className="px-3 py-1 bg-white/60 rounded-full text-xs font-semibold text-gray-700 uppercase tracking-wide">
              {card.kind === 'market'
                ? t('seller:ui.marketInsightsAnimation.typeMarket', 'Market')
                : t('seller:ui.marketInsightsAnimation.typeTip', 'Tip')}
            </span>
          </div>
          {card.trend === 'up' && <SoftIcon name="trendUp" className="w-7 h-7" />}
          {card.trend === 'down' && <SoftIcon name="trendDown" className="w-7 h-7" />}
        </div>
        <h3 className="text-2xl font-bold text-gray-800 mb-4">{t(card.titleKey, card.titleDefault)}</h3>
        <p className="text-lg text-gray-700 mb-4">{t(card.contentKey, { city: cityName, defaultValue: card.contentDefault })}</p>
        {card.highlight && (
          <div className="bg-white/80 rounded-xl p-6 border border-gray-200">
            <p className={`text-4xl font-bold ${TREND_COLOR[card.trend ?? 'neutral']}`}>{card.highlight}</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 mt-6" aria-hidden="true">
        {insights.map((c, i) => (
          <div key={c.contentKey} className={`h-2 rounded-full transition-all duration-300 ${i === index % insights.length ? 'w-8 bg-primary' : 'w-2 bg-gray-300'}`} />
        ))}
      </div>

      <div className="mt-8 text-center">
        <h3 className="text-xl font-bold text-neutral-800">
          {t('seller:ui.marketInsightsAnimation.analyzingYourProperty', 'Analyzing Your Property...')}
        </h3>
        <p className="text-neutral-600 mt-2 max-w-md mx-auto">
          {market
            ? t('seller:ui.marketInsightsAnimation.learnAboutCity', { city: cityName, defaultValue: 'While our AI works, learn about the {{city}} real estate market' })
            : t('seller:ui.marketInsightsAnimation.whileAiWorksTips', 'While our AI works, here are a few tips for a strong listing.')}
        </p>
      </div>

      {market && <MarketStatsGrid market={market} />}
    </div>
  );
};

export default MarketInsightsAnimation;
