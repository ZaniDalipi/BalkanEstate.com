import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatEur as fmt } from '../../../domain/mortgageProfiles';
import type { LoanBreakdown } from '../../../domain/mortgageMath';
import BreakdownDonut, { INTEREST_COLOR, PRINCIPAL_COLOR } from './BreakdownDonut';
import StatTile from './StatTile';

interface MortgageResultsProps {
    monthlyPayment: number;
    breakdown: LoanBreakdown;
    loanTerm: number;
}

/** The monthly payment, the principal/interest split and the totals. */
const MortgageResults: React.FC<MortgageResultsProps> = ({ monthlyPayment, breakdown, loanTerm }) => {
    const { t } = useTranslation(['calculators']);
    return (
    <div className="rounded-2xl bg-gradient-to-br from-primary/[0.06] to-violet-500/[0.04] border border-primary/10 p-5">
        <div className="text-center">
            <p className="text-xs font-semibold text-neutral-600">{t('calculators:mortgage.results.estimatedMonthlyPayment')}</p>
            <p className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-primary via-violet-500 to-primary bg-clip-text text-transparent mt-1 tabular-nums break-words leading-tight px-1">
                {fmt(monthlyPayment)}
            </p>
            <p className="text-[11px] text-neutral-400 mt-0.5">{t('calculators:common.perMonth', '/month')}</p>
        </div>

        {breakdown.totalPayment > 0 && (
            <>
                {/* Donut + legend */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 mt-5">
                    <BreakdownDonut
                        principalPct={breakdown.principalPct}
                        centerLabel={t('calculators:mortgage.results.totalPayment')}
                        centerValue={fmt(breakdown.totalPayment)}
                    />
                    <div className="space-y-2.5 w-full sm:w-auto min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: PRINCIPAL_COLOR }} />
                            <div className="min-w-0">
                                <p className="text-[11px] text-neutral-500 leading-tight">{t('calculators:mortgage.results.principal')}</p>
                                <p className="text-sm font-bold text-neutral-800 tabular-nums break-words">{fmt(breakdown.loanAmount)}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: INTEREST_COLOR }} />
                            <div className="min-w-0">
                                <p className="text-[11px] text-neutral-500 leading-tight">{t('calculators:mortgage.results.interest')}</p>
                                <p className="text-sm font-bold text-neutral-800 tabular-nums break-words">{fmt(breakdown.totalInterest)}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stat tiles — stacked rows on mobile, cards from sm up */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5 mt-5">
                    <StatTile
                        label={t('calculators:mortgage.fields.loanAmount')}
                        value={fmt(breakdown.loanAmount)}
                        accent={PRINCIPAL_COLOR}
                    />
                    <StatTile
                        label={t('calculators:mortgage.results.totalInterest')}
                        value={fmt(breakdown.totalInterest)}
                        accent={INTEREST_COLOR}
                    />
                    <StatTile
                        label={t('calculators:mortgage.results.totalPayment')}
                        value={fmt(breakdown.totalPayment)}
                    />
                </div>
                <p className="text-center text-[11px] text-neutral-400 mt-2.5">
                    {t('calculators:mortgage.breakdown.overYears', { years: loanTerm, defaultValue: 'over {{years}} years' })}
                </p>
            </>
        )}
    </div>
    );
};

export default MortgageResults;
