import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '@/src/shared/utils/currency';
import type { CalculationResults } from '../../../domain/rentVsBuy';

/**
 * Year-by-year cost table. Up to thirty rows, and it only ever changes when a
 * new calculation lands — memoised so that dragging the horizon slider, which
 * re-renders the calculator on every frame, doesn't reconcile it each time.
 */
const YearlyBreakdown = React.memo<{
  rows: CalculationResults['yearlyBreakdown'];
  country: string;
}>(({ rows, country }) => {
  const { t } = useTranslation(['calculators']);
  if (rows.length === 0) return null;
  return (
    <div className="mt-4 text-left">
      <p className="text-xs font-semibold text-neutral-700 mb-2">{t('calculators:rentVsBuy.results.yearlyCostComparison')}</p>
      <div className="space-y-1 max-h-32 overflow-y-auto border border-neutral-200 rounded-lg p-2 bg-neutral-50">
        <div className="flex justify-between items-center text-xs font-semibold text-neutral-600 pb-1 border-b border-neutral-200">
          <span>{t('calculators:rentVsBuy.results.year')}</span>
          <div className="flex gap-4">
            <span className="w-20 text-right">{t('calculators:rentVsBuy.results.rent')}</span>
            <span className="w-20 text-right">{t('calculators:rentVsBuy.results.buy')}</span>
          </div>
        </div>
        {rows.map(({ year, rentCost, buyCost }) => (
          <div key={year} className="flex justify-between items-center text-xs py-1">
            <span className="text-neutral-600 font-medium">{t('calculators:rentVsBuy.results.year')} {year}</span>
            <div className="flex gap-4">
              <span className={`w-20 text-right ${rentCost < buyCost ? 'text-green-600 font-semibold' : 'text-neutral-500'}`}>
                {formatPrice(rentCost, country)}
              </span>
              <span className={`w-20 text-right ${buyCost < rentCost ? 'text-green-600 font-semibold' : 'text-neutral-500'}`}>
                {formatPrice(buyCost, country)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});
YearlyBreakdown.displayName = 'YearlyBreakdown';

export default YearlyBreakdown;
