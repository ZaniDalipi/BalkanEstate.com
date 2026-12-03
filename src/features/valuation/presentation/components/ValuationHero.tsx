import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';

interface ValuationHeroProps {
  /** The trust indicators show only before a report is on screen. */
  showTrust: boolean;
}

/** The page's headline, badge and trust indicators. */
const ValuationHero: React.FC<ValuationHeroProps> = ({ showTrust }) => {
  const { t } = useTranslation(['valuation', 'common']);
  return (
    <div className="relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent" />
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/20 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-20 landscape:py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full border border-primary/20 shadow-sm mb-6"
          >
            <SoftIcon name="sparkles" className="w-5 h-5" />
            <span className="text-sm font-semibold text-primary">{t('valuation:page.badge', 'AI-Powered')}</span>
          </motion.div>

          {/* Main Heading */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-neutral-900 mb-6 leading-tight landscape:text-3xl">
            {t('valuation:page.title', 'What\'s Your Property Worth?')}
          </h1>

          <p className="text-lg sm:text-xl text-neutral-600 max-w-2xl mx-auto mb-8">
            {t('valuation:page.subtitle', 'Get an instant AI-powered estimate based on real market data and comparable sales in your area.')}
          </p>

          {/* Trust Indicators */}
          {showTrust && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-wrap items-center justify-center gap-6 text-sm text-neutral-500"
            >
              <div className="flex items-center gap-2">
                <SoftIcon name="check" className="w-6 h-6" />
                <span>{t('valuation:page.trust1', 'Free & Instant')}</span>
              </div>
              <div className="flex items-center gap-2">
                <SoftIcon name="check" className="w-6 h-6" />
                <span>{t('valuation:page.trust2', 'No Login Required')}</span>
              </div>
              <div className="flex items-center gap-2">
                <SoftIcon name="check" className="w-6 h-6" />
                <span>{t('valuation:page.trust3', 'Based on Real Data')}</span>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default ValuationHero;
