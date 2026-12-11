import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { useRefreshing } from '@/src/shared/hooks/useRefreshing';
import MonthlyPaymentHero from './MonthlyPaymentHero';
import SummaryCards from './SummaryCards';
import CostChart from './CostChart';
import CostBreakdown from './CostBreakdown';
import ResultsSkeleton from './ResultsSkeleton';
import type { FinancingModel } from '../../hooks/useFinancingModel';
import type { EurFormatter } from '../../hooks/useEurFormat';

interface FinancingResultsProps {
  model: FinancingModel | null;
  fmt: EurFormatter;
  revision: number;
}

/** Monthly payment first, then the three cards, the chart and every figure. */
const FinancingResults: React.FC<FinancingResultsProps> = ({ model, fmt, revision }) => {
  const { t } = useTranslation('calculators');
  const refreshing = useRefreshing(String(revision));
  const reduceMotion = useReducedMotion();
  if (model === null) {
    return (
      <p className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-5 text-center text-sm text-neutral-700">
        {t('financing.results.incomplete', { defaultValue: 'Fill in the fields to see your estimated monthly payment.' })}
      </p>
    );
  }
  if (refreshing) return <ResultsSkeleton />;
  return (
    <motion.div
      key={revision}
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <MonthlyPaymentHero model={model} fmt={fmt} />
      {model.totals.financedPrincipal > 0 && (
        <>
          <SummaryCards model={model} fmt={fmt} />
          <CostChart model={model} fmt={fmt} />
          <CostBreakdown model={model} fmt={fmt} />
        </>
      )}
    </motion.div>
  );
};

export default FinancingResults;
