import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

/** The directory's hero (the same layout as the Agents and Agencies pages): heading, subtitle, the totals and the search box (children). */
const DirectoryHero: React.FC<{ stats?: React.ReactNode; children: React.ReactNode }> = ({ stats, children }) => {
  const { t } = useTranslation('businessDirectory');
  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 bg-blue-900" />

      <div className="relative z-10 px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20 landscape:py-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-8 sm:mb-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 300, damping: 28 }}
          >
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold text-white mb-3 sm:mb-5 leading-[1.15] tracking-tight px-2 sm:px-0 landscape:text-3xl">
              {t('hero.title')}
              <span className="block mt-1 sm:mt-2 text-blue-400">
                {t('hero.titleHighlight')}
              </span>
            </h1>
            <p className="text-sm sm:text-base md:text-lg lg:text-xl text-white/70 max-w-2xl mx-auto leading-relaxed px-4 sm:px-0">
              {t('hero.subtitle')}
            </p>
          </motion.div>
          {stats}
          <motion.div
            className="max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.35, type: 'spring', stiffness: 300, damping: 28 }}
          >
            {children}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default DirectoryHero;
