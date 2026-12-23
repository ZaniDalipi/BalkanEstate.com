import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import type { CityMarketData } from '@/src/shared/types';

const CITY_GRADIENTS = ['bg-primary', 'bg-primary', 'bg-emerald-700', 'bg-amber-700', 'bg-slate-700', 'bg-primary'];

const TREND_CHIP: Record<CityMarketData['marketTrend'], { classes: string; arrow: string }> = {
  rising: { classes: 'bg-emerald-500/20 text-emerald-300', arrow: '↑' },
  declining: { classes: 'bg-red-500/20 text-red-300', arrow: '↓' },
  stable: { classes: 'bg-white/15 text-white/70', arrow: '→' },
};

interface Props {
  city: CityMarketData;
  index: number;
  /** A Wikipedia picture for a city without its own photo (null: none, or not yet). */
  wikiImage: string | null | undefined;
  onOpen: () => void;
}

/** One city tile: photo (or a colour), name, country, listings and trend. The first two are wide. */
const PopularCityCard: React.FC<Props> = ({ city, index, wikiImage, onOpen }) => {
  const { t } = useTranslation(['home']);
  const photo = city.imageUrl || (typeof wikiImage === 'string' ? wikiImage : null);
  const trend = city.marketTrend ? TREND_CHIP[city.marketTrend] ?? TREND_CHIP.stable : null;
  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ delay: index * 0.08, type: 'spring', stiffness: 300, damping: 30 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      onClick={onOpen}
      className={`group relative overflow-hidden rounded-xl ${index < 2 ? 'sm:col-span-2 lg:col-span-2 aspect-[16/9]' : 'aspect-[4/3]'}`}
    >
      {photo ? (
        <img src={photo} alt={city.city} className="w-full h-full object-cover transition-transform duration-500" loading="eager" />
      ) : (
        <div className={`w-full h-full ${CITY_GRADIENTS[index % CITY_GRADIENTS.length]}  transition-transform duration-500`} />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4">
        <h3 className="text-base sm:text-lg font-bold text-white">{city.city}</h3>
        <p className="text-xs sm:text-sm text-white/70">{city.country}</p>
        <div className="flex items-center gap-2 mt-0.5">
          {city.listingsCount > 0 && (
            <p className="text-xs text-white/60">{t('home:cities.propertiesCount', { count: city.listingsCount })}</p>
          )}
          {trend && city.listingsCount > 0 && (
            <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${trend.classes}`}>
              {trend.arrow}
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
};

export default PopularCityCard;
