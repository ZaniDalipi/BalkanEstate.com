import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { formatPrice } from '@/src/shared/utils/currency';
import type { PropertyValuation } from '../../../domain/valuation';
import { nonZeroAdjustments, type AdjustmentField } from '../../../domain/valuationReport';

const ADJUSTMENT_LABELS: Record<AdjustmentField, string> = {
  locationAdjustment: 'valuation:breakdown.location',
  conditionAdjustment: 'valuation:breakdown.condition',
  amenitiesAdjustment: 'valuation:breakdown.amenities',
  ageAdjustment: 'valuation:breakdown.age',
};

interface ValueBreakdownProps {
  valuation: PropertyValuation;
}

/** How the estimate is built: base value, the adjustments that apply, total (collapsed). */
const ValueBreakdown: React.FC<ValueBreakdownProps> = ({ valuation }) => {
  const { t } = useTranslation(['valuation']);
  const formatValue = (value: number) => formatPrice(value, valuation.country);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const { breakdown } = valuation;
  return (
    <>
    {/* Value Breakdown Toggle */}
    <button
      type="button"
      onClick={() => setShowBreakdown(!showBreakdown)}
      className="w-full flex items-center justify-between p-4 bg-white rounded-xl border border-neutral-200 hover:border-primary/50 transition-colors"
    >
      <span className="font-semibold text-neutral-800">
        {t('valuation:result.valueBreakdown')}
      </span>
      <svg
        className={`w-5 h-5 text-neutral-500 transition-transform ${showBreakdown ? 'rotate-180' : ''}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    {/* Value Breakdown Content */}
    {showBreakdown && (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        className="bg-white rounded-xl border border-neutral-200 p-5 space-y-4"
      >
        {/* Base Value */}
        <div className="flex justify-between items-center pb-3 border-b border-neutral-100">
          <span className="text-sm font-medium text-neutral-700">
            {t('valuation:breakdown.baseValue')}
          </span>
          <span className="text-sm font-bold text-neutral-900">
            {formatValue(breakdown.baseValue)}
          </span>
        </div>

        {/* Adjustments */}
        {nonZeroAdjustments(breakdown).map((adjustment) => (
          <div key={adjustment.field} className="flex justify-between items-center">
            <span className="text-sm text-neutral-600">{t(ADJUSTMENT_LABELS[adjustment.field])}</span>
            <span className={`text-sm font-semibold ${adjustment.value >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {adjustment.value >= 0 ? '+' : ''}{formatValue(adjustment.value)}
            </span>
          </div>
        ))}

        {/* Total */}
        <div className="flex justify-between items-center pt-3 border-t border-neutral-200">
          <span className="text-sm font-bold text-neutral-900">
            {t('valuation:breakdown.total')}
          </span>
          <span className="text-lg font-extrabold text-primary">
            {formatValue(valuation.estimatedValue)}
          </span>
        </div>
      </motion.div>
    )}
    </>
  );
};

export default ValueBreakdown;
