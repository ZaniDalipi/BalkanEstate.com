import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { usePopularCities } from '../hooks/usePopularCities';
import PopularCityCard from './popular-cities/PopularCityCard';

interface PopularCitiesSectionProps {
  onNavigate: (path: string) => void;
}

const CityCardSkeleton: React.FC<{ large?: boolean }> = ({ large }) => (
  <div className={`relative overflow-hidden rounded-xl bg-slate-100 animate-pulse ${large ? 'sm:col-span-2 lg:col-span-2 aspect-[16/9]' : 'aspect-[4/3]'}`}>
    <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 space-y-2">
      <div className="h-4 bg-slate-200 rounded w-24" />
      <div className="h-3 bg-slate-200 rounded w-16" />
    </div>
  </div>
);

const GRID = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4';

/** Six cities from across the region, each opening its market page. */
const PopularCitiesSection: React.FC<PopularCitiesSectionProps> = ({ onNavigate }) => {
  const { t } = useTranslation(['home']);
  const { cities, wikiImages, isLoading, isError } = usePopularCities();

  if (isError && cities.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-6xl mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t('home:cities.title')}</h2>
            <p className="text-sm text-slate-500 mt-1">{t('home:cities.subtitle')}</p>
          </div>
          <motion.button
            whileHover={{ x: 3 }}
            onClick={() => onNavigate('/explore-cities')}
            className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            {t('home:cities.viewAll')}
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
            </svg>
          </motion.button>
        </motion.div>

        {isLoading && (
          <div className={GRID}>
            {Array.from({ length: 6 }).map((_, i) => <CityCardSkeleton key={i} large={i < 2} />)}
          </div>
        )}

        {!isLoading && cities.length > 0 && (
          <div className={GRID}>
            {cities.slice(0, 6).map((city, i) => (
              <PopularCityCard
                key={city._id}
                city={city}
                index={i}
                wikiImage={wikiImages[city.city]}
                onOpen={() => onNavigate(`/explore-cities/${encodeURIComponent(city.city)}/${encodeURIComponent(city.country)}`)}
              />
            ))}
          </div>
        )}

        {!isLoading && cities.length === 0 && !isError && (
          <div className="text-center py-12 text-slate-400 text-sm">
            {t('home:cities.noData', 'No featured cities available yet.')}
          </div>
        )}

        <div className="mt-6 text-center sm:hidden">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => onNavigate('/explore-cities')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-neutral-100 hover:bg-neutral-200 transition-colors"
          >
            {t('home:cities.viewAll')}
          </motion.button>
        </div>
      </div>
    </section>
  );
};

export default PopularCitiesSection;
