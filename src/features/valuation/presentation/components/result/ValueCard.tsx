import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { formatPrice } from '@/utils/currency';
import type { PropertyValuation } from '../../../domain/valuation';
import { confidenceLevel, type ConfidenceLevel } from '../../../domain/valuationReport';

const CONFIDENCE_TEXT: Record<ConfidenceLevel, string> = { high: 'text-green-600', medium: 'text-yellow-600', low: 'text-orange-600' };
const CONFIDENCE_BAR: Record<ConfidenceLevel, string> = { high: 'bg-green-500', medium: 'bg-yellow-500', low: 'bg-orange-500' };

interface ValueCardProps {
  valuation: PropertyValuation;
}

/** The estimate, its range and how confident it is. */
const ValueCard: React.FC<ValueCardProps> = ({ valuation }) => {
  const { t } = useTranslation(['valuation']);
  const formatValue = (value: number) => formatPrice(value, valuation.country);
  const level = confidenceLevel(valuation.confidenceScore);
  return (
    <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-6 border border-primary/20">
      <div className="text-center">
        <p className="text-sm font-medium text-neutral-600 mb-2">
          {t('valuation:result.estimatedValue')}
        </p>
        <p className="text-4xl sm:text-5xl font-extrabold text-primary mb-3">
          {formatValue(valuation.estimatedValue)}
        </p>
        <div className="flex items-center justify-center gap-2 text-sm text-neutral-600">
          <span>{formatValue(valuation.valueLow)}</span>
          <span>-</span>
          <span>{formatValue(valuation.valueHigh)}</span>
        </div>
      </div>

      {/* Confidence Score */}
      <div className="mt-6 flex items-center justify-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-neutral-600">
            {t('valuation:result.confidence')}:
          </span>
          <span className={`text-sm font-bold ${CONFIDENCE_TEXT[level]}`}>
            {valuation.confidenceScore}% - {t(`valuation:confidence.${level}`)}
          </span>
        </div>
      </div>

      {/* Confidence Bar */}
      <div className="mt-3 h-2 bg-neutral-200 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${valuation.confidenceScore}%` }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className={`h-full rounded-full ${CONFIDENCE_BAR[level]}`}
        />
      </div>
    </div>
  );
};

export default ValueCard;
