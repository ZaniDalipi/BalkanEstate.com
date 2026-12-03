import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';

/** What the calculator offers and how it works, shown before a price is entered. */
const MortgageIntro: React.FC = () => {
  const { t } = useTranslation(['calculators']);
  return (
    <>
      {/* Features Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.4 }}
        className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6"
      >
        <div className="text-center p-6">
          <SoftIcon name="cash" className="inline-block w-12 h-12 mb-4" />
          <h3 className="font-bold text-neutral-800 mb-2">{t('calculators:mortgage.features.accurate', 'Accurate Estimates')}</h3>
          <p className="text-sm text-neutral-600">{t('calculators:mortgage.features.accurateDesc', 'Get precise monthly payment calculations')}</p>
        </div>

        <div className="text-center p-6">
          <SoftIcon name="calculator" className="inline-block w-12 h-12 mb-4" />
          <h3 className="font-bold text-neutral-800 mb-2">{t('calculators:mortgage.features.flexible', 'Flexible Terms')}</h3>
          <p className="text-sm text-neutral-600">{t('calculators:mortgage.features.flexibleDesc', 'Compare different loan terms and rates')}</p>
        </div>

        <div className="text-center p-6">
          <SoftIcon name="globe" className="inline-block w-12 h-12 mb-4" />
          <h3 className="font-bold text-neutral-800 mb-2">{t('calculators:mortgage.features.local', 'Local Currencies')}</h3>
          <p className="text-sm text-neutral-600">{t('calculators:mortgage.features.localDesc', 'Support for all Balkan currencies')}</p>
        </div>
      </motion.div>

      {/* How It Works Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.6 }}
        className="mt-12 bg-neutral-50 rounded-2xl p-6 sm:p-8"
      >
        <h2 className="text-xl font-bold text-neutral-800 mb-6 text-center">
          {t('calculators:mortgage.howItWorks', 'How It Works')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold text-sm">
              1
            </div>
            <div>
              <h4 className="font-semibold text-neutral-800 mb-1">{t('calculators:mortgage.step1Title', 'Enter Property Price')}</h4>
              <p className="text-sm text-neutral-600">{t('calculators:mortgage.step1Desc', 'Input the price of the property you want to buy')}</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold text-sm">
              2
            </div>
            <div>
              <h4 className="font-semibold text-neutral-800 mb-1">{t('calculators:mortgage.step2Title', 'Adjust Parameters')}</h4>
              <p className="text-sm text-neutral-600">{t('calculators:mortgage.step2Desc', 'Set your down payment, loan term, and interest rate')}</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold text-sm">
              3
            </div>
            <div>
              <h4 className="font-semibold text-neutral-800 mb-1">{t('calculators:mortgage.step3Title', 'See Your Payment')}</h4>
              <p className="text-sm text-neutral-600">{t('calculators:mortgage.step3Desc', 'Get your estimated monthly mortgage payment instantly')}</p>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
};

export default MortgageIntro;
