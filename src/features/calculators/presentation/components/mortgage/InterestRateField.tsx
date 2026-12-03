import React from 'react';
import { useTranslation } from 'react-i18next';
import { MORTGAGE_DATA_YEAR } from '../../../domain/mortgageProfiles';
import { MAX_RATE, MIN_RATE } from '../../../domain/mortgageMath';
import type { MortgageCalculatorState } from '../../hooks/useMortgageCalculator';

type InterestRateFieldProps = Pick<MortgageCalculatorState, 'profile' | 'rateInput' | 'rateProblem' | 'changeRate' | 'blurRate'>;

/** The interest rate, with the market's typical range under it. */
const InterestRateField: React.FC<InterestRateFieldProps> = ({ profile, rateInput, rateProblem, changeRate, blurRate }) => {
    const { t } = useTranslation(['calculators']);
    const rateError = rateProblem === 'required'
        ? t('calculators:mortgage.errors.rateRequired', 'Enter an interest rate')
        : rateProblem === 'range'
            ? t('calculators:mortgage.errors.rateRange', 'Rate must be between {{min}}% and {{max}}%', { min: MIN_RATE, max: MAX_RATE })
            : undefined;
    return (
    <div>
        <label htmlFor="interest-rate" className="block text-xs font-semibold text-neutral-700 mb-1">{t('calculators:mortgage.fields.interestRate')}</label>
        <input
            id="interest-rate"
            type="text"
            inputMode="decimal"
            value={rateInput}
            onChange={e => changeRate(e.target.value)}
            onFocus={(e) => e.target.select()}
            onBlur={blurRate}
            aria-invalid={!!rateError}
            aria-describedby={rateError ? 'interest-rate-error' : undefined}
            className={`w-full text-sm font-semibold bg-neutral-50 border rounded-md p-2 text-neutral-900 focus:ring-2 transition-all ${
                rateError
                    ? 'border-red-300 focus:ring-red-200 focus:border-red-400'
                    : 'border-neutral-200 focus:ring-primary/20 focus:border-primary'
            }`}
        />
        {rateError && (
            <p id="interest-rate-error" role="alert" className="text-[11px] font-medium text-red-600 mt-1">{rateError}</p>
        )}
        <p className="text-[10px] text-neutral-500 mt-1.5">
            {t('calculators:mortgage.rateContext', {
                country: profile.name,
                min: profile.rateRange.min,
                max: profile.rateRange.max,
                year: MORTGAGE_DATA_YEAR,
                defaultValue: 'Typical {{country}} rate: {{min}}%–{{max}}% ({{year}} market average). Adjust for your bank\'s offer.',
            })}
        </p>
    </div>
    );
};

export default InterestRateField;
