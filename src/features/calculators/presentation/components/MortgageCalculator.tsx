import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatEur as fmt } from '../../domain/mortgageProfiles';
import { useMortgageCalculator } from '../hooks/useMortgageCalculator';
import DownPaymentField from './mortgage/DownPaymentField';
import InterestRateField from './mortgage/InterestRateField';
import MortgageResults from './mortgage/MortgageResults';
import TermButton from './mortgage/TermButton';

interface MortgageCalculatorProps {
  propertyPrice: number;
  country: string;
}

/** Monthly repayment and total cost of a mortgage on this price, with the market's typical terms. */
const MortgageCalculator: React.FC<MortgageCalculatorProps> = ({ propertyPrice, country }) => {
    const { t } = useTranslation(['calculators']);
    const state = useMortgageCalculator(propertyPrice, country);
    const { profile, termOptions, loanTerm, setLoanTerm } = state;

    return (
        <div className="bg-white rounded-2xl shadow-xl border border-neutral-200/80 overflow-hidden animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-2.5 px-5 py-4 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-b border-neutral-100">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10 flex-shrink-0"><SoftIcon name="moneybag" className="w-7 h-7" /></span>
                <div className="min-w-0">
                    <h3 className="text-sm font-bold text-neutral-800 leading-tight truncate">{t('calculators:mortgage.title')}</h3>
                    <p className="text-[11px] text-neutral-500 truncate">{profile.name}</p>
                </div>
            </div>

            <div className="p-5 space-y-5">
                <div className="flex items-baseline justify-between gap-3">
                    <label className="text-xs font-medium text-neutral-500 flex-shrink-0">{t('calculators:mortgage.fields.propertyPrice')}</label>
                    <p className="text-lg font-bold text-neutral-800 tabular-nums text-right break-words min-w-0">{fmt(propertyPrice)}</p>
                </div>

                <DownPaymentField {...state} />

                 <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">{t('calculators:mortgage.fields.loanTerm')}</label>
                    <div className="flex items-center space-x-1 bg-neutral-100 p-1 rounded-full border border-neutral-200">
                        {termOptions.map(term => (
                            <TermButton key={term} term={term} selectedTerm={loanTerm} onClick={setLoanTerm} yrsLabel={t('calculators:mortgage.fields.yrs')} />
                        ))}
                    </div>
                </div>

                <InterestRateField {...state} />

                <MortgageResults monthlyPayment={state.monthlyPayment} breakdown={state.breakdown} loanTerm={loanTerm} />
            </div>

            <p className="text-center text-[10px] text-neutral-400 px-5 pb-4">
                {t('calculators:mortgage.disclaimer')}
            </p>
        </div>
    );
};

export default MortgageCalculator;
