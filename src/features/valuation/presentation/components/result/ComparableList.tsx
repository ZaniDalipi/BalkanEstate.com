import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { formatPrice } from '@/src/shared/utils/currency';
import type { PropertyValuation } from '../../../domain/valuation';

interface ComparableListProps {
  valuation: PropertyValuation;
}

/** The comparable sales behind the estimate (collapsed; nothing when there are none). */
const ComparableList: React.FC<ComparableListProps> = ({ valuation }) => {
  const { t } = useTranslation(['valuation']);
  const formatValue = (value: number) => formatPrice(value, valuation.country);
  const [showComparables, setShowComparables] = useState(false);
  if (!valuation.comparables || valuation.comparables.length === 0) return null;
  return (
  <>
    <button
      type="button"
      onClick={() => setShowComparables(!showComparables)}
      className="w-full flex items-center justify-between p-4 bg-white rounded-xl border border-neutral-200 hover:border-primary/50 transition-colors"
    >
      <span className="font-semibold text-neutral-800">
        {t('valuation:result.comparableProperties')} ({valuation.comparables.length})
      </span>
      <svg
        className={`w-5 h-5 text-neutral-500 transition-transform ${showComparables ? 'rotate-180' : ''}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    {/* Comparable Properties Content */}
    {showComparables && (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        className="space-y-3"
      >
        {valuation.comparables.map((comp, index) => (
          <div
            key={index}
            className="bg-white rounded-xl border border-neutral-200 p-4"
          >
            <div className="flex justify-between items-start mb-2">
              <p className="text-sm font-medium text-neutral-800 line-clamp-1 flex-1">
                {comp.address}
              </p>
              <span className="text-sm font-bold text-primary ml-2">
                {formatValue(comp.price)}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs text-neutral-500">
              <span>{comp.sqft} m²</span>
              <span>{comp.beds} {t('valuation:result.beds')}</span>
              <span>{comp.baths} {t('valuation:result.baths')}</span>
              <span>{formatValue(comp.pricePerSqm)}/m²</span>
            </div>
          </div>
        ))}
      </motion.div>
    )}
  </>
  );
};

export default ComparableList;
