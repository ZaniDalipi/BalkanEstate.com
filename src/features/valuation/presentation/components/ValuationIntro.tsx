import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';

/** Why and how to use the valuation, shown below the form. */
const ValuationIntro: React.FC = () => {
  const { t } = useTranslation(['valuation', 'common']);
  return (
    <>
      {/* Features Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.4 }}
        className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8"
      >
        <div className="text-center group">
          <SoftIcon name="bolt" className="inline-block w-16 h-16 mb-5 group-hover:scale-110 transition-transform" />
          <h3 className="font-bold text-neutral-800 mb-2 text-lg">{t('valuation:features.instant.title')}</h3>
          <p className="text-sm text-neutral-600 leading-relaxed">{t('valuation:features.instant.description')}</p>
        </div>

        <div className="text-center group">
          <SoftIcon name="lightbulb" className="inline-block w-16 h-16 mb-5 group-hover:scale-110 transition-transform" />
          <h3 className="font-bold text-neutral-800 mb-2 text-lg">{t('valuation:features.ai.title')}</h3>
          <p className="text-sm text-neutral-600 leading-relaxed">{t('valuation:features.ai.description')}</p>
        </div>

        <div className="text-center group">
          <SoftIcon name="chart" className="inline-block w-16 h-16 mb-5 group-hover:scale-110 transition-transform" />
          <h3 className="font-bold text-neutral-800 mb-2 text-lg">{t('valuation:features.market.title')}</h3>
          <p className="text-sm text-neutral-600 leading-relaxed">{t('valuation:features.market.description')}</p>
        </div>
      </motion.div>

      {/* How It Works Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.6 }}
        className="mt-16 bg-gradient-to-br from-neutral-50 to-neutral-100/50 rounded-3xl p-8 sm:p-10 border border-neutral-200/50"
      >
        <h2 className="text-2xl font-bold text-neutral-800 mb-8 text-center">
          {t('valuation:howItWorks.title')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
          {[
            { num: 1, title: t('valuation:howItWorks.step1.title'), desc: t('valuation:howItWorks.step1.description'), color: 'from-primary to-primary/80' },
            { num: 2, title: t('valuation:howItWorks.step2.title'), desc: t('valuation:howItWorks.step2.description'), color: 'from-blue-500 to-blue-600' },
            { num: 3, title: t('valuation:howItWorks.step3.title'), desc: t('valuation:howItWorks.step3.description'), color: 'from-green-500 to-green-600' },
          ].map((step, index) => (
            <div key={step.num} className="relative">
              {/* Connector line */}
              {index < 2 && (
                <div className="hidden sm:block absolute top-6 left-1/2 w-full h-0.5 bg-gradient-to-r from-neutral-300 to-neutral-200" />
              )}
              <div className="relative flex flex-col items-center text-center">
                <div className={`w-12 h-12 bg-gradient-to-br ${step.color} text-white rounded-full flex items-center justify-center font-bold text-lg shadow-lg mb-4 relative z-10`}>
                  {step.num}
                </div>
                <h4 className="font-semibold text-neutral-800 mb-2">{step.title}</h4>
                <p className="text-sm text-neutral-600">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Stats Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.8 }}
        className="mt-16 grid grid-cols-3 gap-4 sm:gap-8"
      >
        {[
          { value: '50K+', label: t('valuation:stats.valuations', 'Valuations') },
          { value: '95%', label: t('valuation:stats.accuracy', 'Accuracy') },
          { value: '11', label: t('valuation:stats.countries', 'Balkan Countries') },
        ].map((stat, index) => (
          <div key={index} className="text-center">
            <p className="text-2xl sm:text-3xl font-extrabold text-primary mb-1">{stat.value}</p>
            <p className="text-xs sm:text-sm text-neutral-500">{stat.label}</p>
          </div>
        ))}
      </motion.div>
    </>
  );
};

export default ValuationIntro;
