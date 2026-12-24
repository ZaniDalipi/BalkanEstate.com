import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '@/src/shared/utils/currency';
import { ListingTypePicture } from '@/src/shared/illustrations';
import type { CalculationResults, Verdict } from '../../../domain/rentVsBuy';
import YearlyBreakdown from './YearlyBreakdown';

interface RentVsBuyResultsProps {
  results: CalculationResults | null;
  verdict: Verdict | null;
  isCalculating: boolean;
  planningToStay: number;
  country: string;
}

/** The verdict, both totals and the yearly table, in a fixed-height box. */
const RentVsBuyResults: React.FC<RentVsBuyResultsProps> = ({ results, verdict, isCalculating, planningToStay, country }) => {
  const { t } = useTranslation(['calculators']);
  const isBuyCheaper = verdict?.decision === 'Buy';
  const verdictColor = isBuyCheaper ? 'text-green-600' : 'text-red-600';
  return (
    <>
    {/* Fixed Height Results Container with Scrollable Yearly Breakdown.
        Results stay on screen while the next figures are computed: swapping
        the whole block out for a spinner on every step of a drag tore down
        and rebuilt this subtree ~60 times a second, which is what made the
        slider stutter. Only the very first calculation shows the spinner. */}
    <div className="min-h-[280px]">
      {isCalculating && !results ? (
        <div className="flex items-center justify-center h-32">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <p className="text-xs text-neutral-500 mt-2">{t('calculators:rentVsBuy.calculating')}</p>
          </div>
        </div>
      ) : results && verdict ? (
        <div
          className="border-t border-neutral-200 pt-3 text-center transition-opacity duration-200"
          style={{ opacity: isCalculating ? 0.55 : 1 }}
          aria-busy={isCalculating || undefined}
        >
          <p className="text-xs font-semibold text-neutral-600">{t('calculators:rentVsBuy.results.cheaperTo', { years: planningToStay })}</p>
          <p className={`text-3xl font-extrabold my-0.5 ${verdictColor}`}>
            {verdict.decision === 'Buy' ? t('calculators:rentVsBuy.results.buy') : t('calculators:rentVsBuy.results.rent')}
          </p>
          <p className="text-sm font-semibold text-neutral-700">
            {t('calculators:rentVsBuy.results.estimatedSavings')}: {formatPrice(verdict.savings, country)}
          </p>

          {verdict.breakEvenYear && verdict.breakEvenYear <= planningToStay && (
            <p className="text-xs text-neutral-500 mt-1">
              {t('calculators:rentVsBuy.results.breakEvenPoint')}: {verdict.breakEvenYear} {t('calculators:rentVsBuy.fields.years')}
            </p>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className={`p-2 rounded-lg border ${!isBuyCheaper ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
              <div className={`flex items-center gap-1.5 font-bold ${!isBuyCheaper ? 'text-green-700' : 'text-red-700'}`}>
                <ListingTypePicture type="rent" className="w-6 h-6" />
                <p className="text-sm">{t('calculators:rentVsBuy.results.rent')}</p>
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5">{t('calculators:rentVsBuy.results.totalCostToRent')}</p>
              <p className={`text-base font-bold ${!isBuyCheaper ? 'text-green-700' : 'text-red-700'}`}>
                {formatPrice(results.totalRentCost, country)}
              </p>
            </div>
            <div className={`p-2 rounded-lg border ${isBuyCheaper ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
              <div className={`flex items-center gap-1.5 font-bold ${isBuyCheaper ? 'text-green-700' : 'text-red-700'}`}>
                <ListingTypePicture type="sale" className="w-6 h-6" />
                <p className="text-sm">{t('calculators:rentVsBuy.results.own')}</p>
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5">{t('calculators:rentVsBuy.results.netCostToOwn')}</p>
              <p className={`text-base font-bold ${isBuyCheaper ? 'text-green-700' : 'text-red-700'}`}>
                {formatPrice(results.netBuyCost, country)}
              </p>
            </div>
          </div>

          <YearlyBreakdown rows={results.yearlyBreakdown} country={country} />
        </div>
      ) : (
        // Empty placeholder that maintains exact same height including yearly breakdown
        <div className="border-t border-neutral-200 pt-3 h-64 invisible">
          <div className="text-center">
            <p className="text-xs font-semibold text-neutral-600">{t('calculators:ui.rentVsBuyCalculator.after8YearsItS', 'After 8 years, it\'s cheaper to')}</p>
            <p className="text-3xl font-extrabold my-0.5 text-transparent">{t('calculators:ui.rentVsBuyCalculator.buy', 'Buy')}</p>
            <p className="text-sm font-semibold text-neutral-700 opacity-0">
              {t('calculators:ui.rentVsBuyCalculator.estimatedSavings0', 'Estimated savings: $0')}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 opacity-0">
              <div className="p-2 rounded-lg border">
                <p className="text-[11px]">{t('calculators:ui.rentVsBuyCalculator.totalCostToRent', 'Total Cost to Rent')}</p>
                <p className="text-base font-bold">$0</p>
              </div>
              <div className="p-2 rounded-lg border">
                <p className="text-[11px]">{t('calculators:ui.rentVsBuyCalculator.netCostToOwn', 'Net Cost to Own')}</p>
                <p className="text-base font-bold">$0</p>
              </div>
            </div>
            <div className="mt-4 text-left opacity-0">
              <p className="text-xs font-semibold text-neutral-700 mb-2">{t('calculators:ui.rentVsBuyCalculator.yearlyCostComparison', 'Yearly Cost Comparison')}</p>
              <div className="space-y-1 max-h-32 overflow-y-auto border border-neutral-200 rounded-lg p-2 bg-neutral-50">
                <div className="flex justify-between items-center text-xs">
                  <span>{t('calculators:ui.rentVsBuyCalculator.year1', 'Year 1')}</span>
                  <div className="flex gap-4">
                    <span className="w-20 text-right">$0</span>
                    <span className="w-20 text-right">$0</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
};

export default RentVsBuyResults;
