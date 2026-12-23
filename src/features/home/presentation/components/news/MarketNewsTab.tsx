import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';
import { useRealEstateNews } from '../../hooks/useRealEstateNews';
import NewsCard from './NewsCard';
import { COUNTRY_FLAGS } from './newsStyles';

/** The market-news tab: country chips, then six stories for the chosen country. */
const MarketNewsTab: React.FC = () => {
  const { t } = useTranslation('home');
  const { news, countries, selectedCountry, setSelectedCountry } = useRealEstateNews();
  return (
    <motion.div key="news-tab" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
        {/* Country filter tabs */}
        <div className="flex gap-1.5 sm:gap-2 mb-6 sm:mb-8 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0 sm:justify-center sm:flex-wrap">
          {countries.map((country) => (
            <motion.button
              key={country}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedCountry(country)}
              className={`px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-medium whitespace-nowrap transition-all flex-shrink-0 inline-flex items-center gap-1.5 ${
                selectedCountry === country
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 border border-neutral-200 hover:bg-neutral-50'
              }`}
            >
              {country === 'All'
                ? <SoftIcon name="globe" className="w-4 h-4" />
                : COUNTRY_FLAGS[country] && <span className="text-sm">{COUNTRY_FLAGS[country]}</span>}
              {country === 'All' ? t('home:news.filterAll', 'All') : country}
            </motion.button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={selectedCountry}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {news.slice(0, 6).map((item, i) => (
              <NewsCard key={item.id} item={item} index={i} t={t as (key: string, fallback?: string) => string} />
            ))}
          </motion.div>
        </AnimatePresence>

        {news.length === 0 && (
          <div className="text-center py-8 sm:py-12 text-slate-400 text-xs sm:text-sm">
            {t('home:news.noNews', 'No news available for this country yet.')}
          </div>
        )}
    </motion.div>
  );
};

export default MarketNewsTab;
