import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PropertyValuation } from '../../domain/valuation';
import MarketReferencePanel from './MarketReferencePanel';
import ReportHeader from './result/ReportHeader';
import ValueCard from './result/ValueCard';
import QuickStats from './result/QuickStats';
import ValueBreakdown from './result/ValueBreakdown';
import ComparableList from './result/ComparableList';
import PropertySummary from './result/PropertySummary';

interface ValuationResultProps {
  valuation: PropertyValuation;
  onNewValuation: () => void;
}

/** The valuation report, then the next steps (value another property, list this one). */
const ValuationResult: React.FC<ValuationResultProps> = ({ valuation, onNewValuation }) => {
  const { t } = useTranslation(['valuation', 'common']);
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <ReportHeader valuation={valuation} />
      <ValueCard valuation={valuation} />
      <QuickStats valuation={valuation} />

      {/* Market Reference — official vs. our listings */}
      <MarketReferencePanel
        countryName={valuation.country}
        city={valuation.city}
        comparePricePerSqm={valuation.pricePerSqm}
        embedded
      />

      {/* AI Insights */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-100">
        <div className="flex items-start gap-3">
          <SoftIcon name="lightbulb" className="flex-shrink-0 w-10 h-10" />
          <div>
            <h4 className="text-sm font-semibold text-blue-900 mb-1">
              {t('valuation:result.aiInsights')}
            </h4>
            <p className="text-sm text-blue-800 leading-relaxed">
              {valuation.aiInsights}
            </p>
          </div>
        </div>
      </div>

      <ValueBreakdown valuation={valuation} />
      <ComparableList valuation={valuation} />
      <PropertySummary valuation={valuation} />

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onNewValuation}
          className="flex-1 py-3 px-6 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {t('valuation:result.newValuation')}
        </button>
      </div>

      {/* CTA to List Property */}
      <div className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-xl p-5 border border-primary/20 text-center">
        <h4 className="text-lg font-bold text-neutral-800 mb-2">
          {t('valuation:result.readyToSell')}
        </h4>
        <p className="text-sm text-neutral-600 mb-4">
          {t('valuation:result.listPropertyCTA')}
        </p>
        <a
          href="/sell"
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-colors"
        >
          {t('valuation:result.listPropertyButton')}
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </a>
      </div>
    </motion.div>
  );
};

export default ValuationResult;
