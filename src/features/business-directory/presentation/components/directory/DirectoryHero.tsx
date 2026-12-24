import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { AnimatedNumber } from '@/src/shared/components/ui/Animations';
import type { BusinessListingsResponse } from '@/src/shared/types/businessListing.types';
import DirectorySearchBox, { type DirectorySearchBoxProps } from './DirectorySearchBox';

interface DirectoryHeroProps extends DirectorySearchBoxProps {
  total: number;
  /** Absent while loading, and on a tab that has none. */
  counts?: BusinessListingsResponse['counts'];
}

/** Heading, figures and search: the same layout as the Agents and Agencies pages. */
const DirectoryHero: React.FC<DirectoryHeroProps> = ({ total, counts, box, onCategory }) => {
  const { t } = useTranslation('businessDirectory');

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 bg-blue-900" />



      {/* Main hero content */}
      <div className="relative z-10 px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20 landscape:py-6">
        <div className="max-w-7xl mx-auto">
          {/* Heading */}
          <motion.div
            className="text-center mb-8 sm:mb-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 300, damping: 28 }}
          >
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold text-white mb-3 sm:mb-5 leading-[1.15] tracking-tight px-2 sm:px-0 landscape:text-3xl">
              {t('hero.title')}
              <span
                className="block mt-1 sm:mt-2 text-blue-400"
              >
                {t('hero.titleHighlight')}
              </span>
            </h1>
            <p className="text-sm sm:text-base md:text-lg lg:text-xl text-white/70 max-w-2xl mx-auto leading-relaxed px-4 sm:px-0">
              {t('hero.subtitle')}
            </p>
          </motion.div>


          {/* Stats row — same tinted cards as the Agents and Agencies pages */}
          {counts && total > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 max-w-4xl mx-auto mb-8 sm:mb-10">
              {[
                { value: total, label: t('stats.totalListings'), tint: 'bg-blue-500/25 hover:bg-blue-500/35' },
                { value: counts.businesses, label: t('stats.businesses'), tint: 'bg-emerald-500/25 hover:bg-emerald-500/35' },
                { value: counts.individuals, label: t('stats.professionals'), tint: 'bg-violet-500/25 hover:bg-violet-500/35' },
                { value: counts.categories, label: t('stats.categories'), tint: 'bg-amber-500/25 hover:bg-amber-500/35' },
              ].map((stat) => (
                <div key={stat.label} className={`backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-4 lg:p-6 border border-white/20 text-center transition-all ${stat.tint}`}>
                  <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-1">
                    <AnimatedNumber value={stat.value} duration={1200} />
                  </div>
                  <div className="text-[10px] sm:text-xs lg:text-sm text-white/60 font-medium uppercase tracking-wide">{stat.label}</div>
                </div>
              ))}
            </div>
          )}

          <DirectorySearchBox box={box} onCategory={onCategory} />
        </div>
      </div>

    </div>
  );
};

export default DirectoryHero;
