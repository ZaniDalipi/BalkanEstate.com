import React from 'react';
import { motion } from 'framer-motion';
import ValuationForm from '../components/ValuationForm';
import ValuationResult from '../components/ValuationResult';
import MarketReferencePanel from '../components/MarketReferencePanel';
import ValuationHistory from '../components/ValuationHistory';
import ValuationSeo from '../components/ValuationSeo';
import ValuationHero from '../components/ValuationHero';
import ValuationIntro from '../components/ValuationIntro';
import { useValuationFlow } from '../hooks/useValuationFlow';
import Footer from '@/components/shared/Footer';
import { useAppContext } from '@/context/AppContext';

/** /valuation: a free estimate for any Balkan property, with the visitor's past reports. */
const ValuationPage: React.FC = () => {
  const { state } = useAppContext();
  const {
    valuation, history, isPending,
    handleSubmit, handleNewValuation, handleOpenHistory, handleRemoveHistory, handleClearHistory,
  } = useValuationFlow(!!state?.isAuthenticated);

  return (
    <div className="min-h-screen bg-gradient-to-b from-neutral-50 via-white to-neutral-50">
      <ValuationSeo />
      <ValuationHero showTrust={!valuation} />

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12 -mt-6">
        {valuation ? (
          <ValuationResult valuation={valuation} onNewValuation={handleNewValuation} />
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="bg-white rounded-3xl shadow-2xl shadow-neutral-200/50 border border-neutral-200/80 p-6 sm:p-8 relative overflow-hidden"
          >
            {/* Decorative corner */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/5 to-transparent rounded-bl-full" />

            <ValuationForm onSubmit={handleSubmit} isLoading={isPending} />
          </motion.div>
        )}

        {/* Saved valuations history */}
        {!valuation && history.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.25 }}
            className="mt-10"
          >
            <ValuationHistory
              items={history}
              onOpen={handleOpenHistory}
              onRemove={handleRemoveHistory}
              onClear={handleClearHistory}
            />
          </motion.div>
        )}

        {/* Market Explorer — choose your data source */}
        {!valuation && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.3 }}
            className="mt-10"
          >
            <MarketReferencePanel />
          </motion.div>
        )}

        {!valuation && <ValuationIntro />}
      </div>

      <Footer />
    </div>
  );
};

export default ValuationPage;
