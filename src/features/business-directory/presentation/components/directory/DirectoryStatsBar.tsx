import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { AnimatedNumber } from '@/src/components/ui/Animations';
import type { DirectoryStats } from '../../../domain/directoryFilters';
import { scaleInVariants } from './directoryMotion';

/** Totals under the hero: listings, businesses, professionals and categories. */
const DirectoryStatsBar: React.FC<{ total: number; stats: DirectoryStats }> = ({ total, stats }) => {
  const { t } = useTranslation('businessDirectory');
  const items: { icon: SoftIconName; value: number; label: string }[] = [
    { icon: 'chart', value: total, label: t('stats.totalListings') },
    { icon: 'store', value: stats.businesses, label: t('stats.businesses') },
    { icon: 'user', value: stats.individuals, label: t('stats.professionals') },
    { icon: 'tag', value: stats.categories, label: t('stats.categories') },
  ];
  return (
    <motion.div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4 sm:-mt-6 mb-6 relative z-10"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.5 }}
      variants={scaleInVariants}
    >
      <div className="liquid-surface rounded-[28px] p-3 sm:p-5">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {items.map((stat, i) => (
            <motion.div
              key={stat.label}
              className="liquid-control rounded-2xl p-3 text-center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, type: 'spring', stiffness: 200, damping: 20 }}
            >
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <SoftIcon name={stat.icon} className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0" />
                <span className="text-2xl sm:text-3xl font-black text-neutral-900">
                  <AnimatedNumber value={stat.value} duration={1200} />
                </span>
              </div>
              <p className="text-xs sm:text-sm text-neutral-500 font-medium">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default DirectoryStatsBar;
