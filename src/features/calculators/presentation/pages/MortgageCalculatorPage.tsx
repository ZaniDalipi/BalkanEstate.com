import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import MortgageCalculator from '../components/MortgageCalculator';
import { SoftIcon } from '@/src/shared/illustrations';
import Footer from '@/components/shared/Footer';
import { SEO } from '@/src/components/seo';
import MortgagePriceForm from '../components/MortgagePriceForm';
import MortgageIntro from '../components/MortgageIntro';
import { validatePrice } from '@/shared/utils/validation';

const MortgageCalculatorPage: React.FC = () => {
  const { t } = useTranslation(['calculators', 'common']);
  const [propertyPrice, setPropertyPrice] = useState<number>(100000);
  const [country, setCountry] = useState<string>('MK');
  const [showCalculator, setShowCalculator] = useState(false);
  const [priceError, setPriceError] = useState<string | undefined>();

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    // Validate at the form boundary (CLAUDE.md validation pattern).
    const result = validatePrice(propertyPrice, { min: 1000, max: 1_000_000_000 });
    if (!result.isValid) {
      setPriceError(result.error);
      return;
    }
    setPriceError(undefined);
    setShowCalculator(true);
  };

  const handleReset = () => {
    setShowCalculator(false);
  };

  const handlePriceChange = (value: number) => {
    const next = Math.max(0, value || 0);
    setPropertyPrice(next);
    if (priceError) setPriceError(undefined); // clear error as the user corrects it
  };


  return (
    <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white">
      <SEO
        title={t('calculators:seo.mortgageTitle', 'Mortgage Calculator')}
        description={t('calculators:seo.mortgageDescription', 'Estimate monthly mortgage repayments and total interest for a property purchase in the Balkans, and compare renting with buying.')}
      />
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent py-12 sm:py-16 landscape:py-6">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <SoftIcon name="calculator" className="inline-block w-16 h-16 mb-6" />
            <h1 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 mb-4 landscape:text-2xl">
              {t('calculators:mortgage.title')}
            </h1>
            <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
              {t('calculators:mortgage.description')}
            </p>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {showCalculator ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <MortgageCalculator propertyPrice={propertyPrice} country={country} />
            <div className="mt-6 text-center">
              <button
                onClick={handleReset}
                className="px-6 py-2.5 text-sm font-semibold text-primary border-2 border-primary rounded-lg hover:bg-primary hover:text-white transition-colors"
              >
                {t('calculators:common.reset')}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="bg-white rounded-2xl shadow-xl border border-neutral-200 p-6 sm:p-8"
          >
            <MortgagePriceForm
              country={country}
              propertyPrice={propertyPrice}
              priceError={priceError}
              onCountryChange={setCountry}
              onPriceChange={handlePriceChange}
              onSubmit={handleCalculate}
            />
          </motion.div>
        )}

        {!showCalculator && <MortgageIntro />}
      </div>

      <Footer />
    </div>
  );
};

export default MortgageCalculatorPage;
