import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getCurrencySymbol } from '@/src/shared/utils/currency';
import { ChevronDownIcon, ChevronUpIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { ADVANCED_DEFAULTS } from '../../domain/rentVsBuy';
import { useRentVsBuy } from '../hooks/useRentVsBuy';
import StayHorizon from './rentVsBuy/StayHorizon';
import AdvancedSettings from './rentVsBuy/AdvancedSettings';
import RentVsBuyResults from './rentVsBuy/RentVsBuyResults';

interface RentVsBuyCalculatorProps {
  propertyPrice: number;
  country: string;
}

/** Is renting or buying this home cheaper over the years the visitor plans to stay? */
const RentVsBuyCalculator: React.FC<RentVsBuyCalculatorProps> = ({ propertyPrice, country }) => {
  const { t } = useTranslation(['calculators']);
  const {
    suggestedRent, estimatedRent, setEstimatedRent, planningToStay, setPlanningToStay,
    advanced, setAdvancedField, isCalculating, results, verdict,
  } = useRentVsBuy(propertyPrice);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const currencySymbol = getCurrencySymbol(country);

  return (
    <div className="bg-white p-4 rounded-xl shadow-lg border border-neutral-200 animate-fade-in">
      <div className="flex items-center gap-2 mb-3">
        <SoftIcon name="scales" className="w-7 h-7" />
        <h3 className="text-base font-bold text-neutral-800">{t('calculators:rentVsBuy.title')}</h3>
      </div>

      <div className="space-y-4">
        <StayHorizon
          planningToStay={planningToStay}
          onChange={setPlanningToStay}
          verdict={verdict}
          breakEvenYear={results?.breakEvenYear}
        />

        <div className="relative">
          <input
            type="number"
            id="estimated-rent"
            value={estimatedRent}
            onChange={e => setEstimatedRent(e.target.value)}
            placeholder={`${currencySymbol} ${suggestedRent.toLocaleString('de-DE')}`}
            className="w-full text-sm font-semibold bg-neutral-100 border-neutral-200 border rounded-md p-2 text-neutral-900"
          />
          <label htmlFor="estimated-rent" className="block text-xs font-semibold text-neutral-700 mb-1 absolute -top-2.5 left-3 bg-white px-1 text-[11px]">
            {t('calculators:rentVsBuy.fields.estimatedMonthlyRent')}
          </label>
        </div>

        <div>
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex justify-between items-center w-full text-xs font-semibold text-neutral-700 p-2 hover:bg-neutral-50 rounded-md transition-colors"
          >
            <span>{t('calculators:rentVsBuy.advanced.title')}</span>
            {showAdvanced ? <ChevronUpIcon className="w-4 h-4"/> : <ChevronDownIcon className="w-4 h-4"/>}
          </button>
          
          {showAdvanced && (
            <AdvancedSettings values={advanced} placeholders={ADVANCED_DEFAULTS} onChange={setAdvancedField} />
          )}
        </div>

        <RentVsBuyResults
          results={results}
          verdict={verdict}
          isCalculating={isCalculating}
          planningToStay={planningToStay}
          country={country}
        />
      </div>

      <p className="text-center text-[10px] text-neutral-400 mt-4">
        {t('calculators:rentVsBuy.disclaimer')}
      </p>
    </div>
  );
};

export default RentVsBuyCalculator;
