import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import TouchSlider, { RISK_RAMP, TONE_BAD, TONE_GOOD, TONE_WARN } from '@/src/components/ui/TouchSlider';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatEur as fmt } from '../../../domain/mortgageProfiles';
import { depositBand } from '../../../domain/mortgageMath';
import type { MortgageCalculatorState } from '../../hooks/useMortgageCalculator';

/** Single currency across the calculator: euros. */
const currencySymbol = '€';

type DownPaymentFieldProps = Pick<MortgageCalculatorState,
  'downPayment' | 'setDownPayment' | 'downPaymentType' | 'downPaymentAmount' | 'changeDownPayment' |
  'changeDownPaymentType' | 'sliderMax' | 'sliderStep' | 'sliderPercent' | 'depositShare' |
  'isSliderActive' | 'handleSliderStart' | 'handleSliderEnd'>;

/**
 * The deposit, as a slider and a field, in % or €. Its colour, bubble and the
 * label under it answer "is this a comfortable deposit?".
 */
const DownPaymentField: React.FC<DownPaymentFieldProps> = ({
  downPayment, setDownPayment, downPaymentType, downPaymentAmount, changeDownPayment, changeDownPaymentType,
  sliderMax, sliderStep, sliderPercent, depositShare, isSliderActive, handleSliderStart, handleSliderEnd,
}) => {
    const { t } = useTranslation(['calculators']);
    const [dpFocused, setDpFocused] = useState(false); // blank the field only while editing
    const depositTone = useMemo(() => {
        const band = depositBand(depositShare);
        if (band === 'strong') {
            return {
                ...TONE_GOOD,
                ramp: RISK_RAMP,
                label: t('calculators:mortgage.deposit.strong', { defaultValue: 'Strong deposit' }),
                className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            };
        }
        if (band === 'fair') {
            return {
                ...TONE_WARN,
                ramp: RISK_RAMP,
                label: t('calculators:mortgage.deposit.fair', { defaultValue: 'Fair deposit' }),
                className: 'bg-amber-50 text-amber-700 border-amber-200',
            };
        }
        return {
            ...TONE_BAD,
            ramp: RISK_RAMP,
            label: t('calculators:mortgage.deposit.low', { defaultValue: 'Low deposit' }),
            className: 'bg-red-50 text-red-700 border-red-200',
        };
    }, [depositShare, t]);

    return (
    <div>
        <div className="flex justify-between items-center mb-2">
            <label className="text-xs font-semibold text-neutral-700">{t('calculators:mortgage.fields.downPayment')}</label>
            <div className="bg-neutral-100 p-0.5 rounded-full flex items-center text-xs font-semibold">
                <button onClick={() => changeDownPaymentType('percent')} className={`px-3.5 py-2 sm:px-2.5 sm:py-1 rounded-full transition-all ${downPaymentType === 'percent' ? 'bg-white shadow-sm text-primary' : 'text-neutral-500'}`}>%</button>
                <button onClick={() => changeDownPaymentType('amount')} className={`px-3.5 py-2 sm:px-2.5 sm:py-1 rounded-full transition-all ${downPaymentType === 'amount' ? 'bg-white shadow-sm text-primary' : 'text-neutral-500'}`}>{currencySymbol}</button>
            </div>
        </div>

        {/* Slider. Colour runs red → amber → green along the
            track, so where the thumb sits also says whether the
            deposit is a comfortable one. */}
        <div className="relative mt-2">
            {/* Scale markers above the track */}
            <div className="flex justify-between items-center mb-3 px-1">
                {[0, 25, 50, 75, 100].map(mark => (
                    <span
                        key={mark}
                        className="text-[10px] sm:text-xs font-semibold transition-colors duration-300 min-w-[28px] text-center"
                        style={{ color: sliderPercent >= mark ? depositTone.accent : '#A3A3A3' }}
                    >
                        {mark}%
                    </span>
                ))}
            </div>

            <TouchSlider
                value={Number.isFinite(downPayment) ? downPayment : 0}
                min={0}
                max={sliderMax}
                step={sliderStep}
                onChange={setDownPayment}
                onDragStart={handleSliderStart}
                onDragEnd={handleSliderEnd}
                disabled={sliderMax <= 0}
                active={isSliderActive}
                tone={depositTone}
                icon={<SoftIcon name="cash" className="w-4 h-4" />}
                ariaLabel={t('calculators:mortgage.fields.downPayment')}
                valueText={`${depositTone.label}: ${downPaymentType === 'percent' ? `${downPayment}%` : fmt(downPayment)}`}
                bubbleLabel={downPaymentType === 'percent' ? `${downPayment}%` : fmt(downPayment)}
            />
        </div>

        {/* Value display with input */}
        <div className="flex items-center justify-between gap-2 mt-2">
            <div className="min-w-0">
                <p
                    className="text-sm font-semibold tabular-nums break-words min-w-0 transition-colors duration-300"
                    style={{ color: depositTone.accent }}
                >
                    {fmt(downPaymentAmount)}
                </p>
                {/* The verdict in words: colour is never the only cue. */}
                <span className={`inline-block mt-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${depositTone.className}`}>
                    {depositTone.label}
                </span>
            </div>
            <input
                type="number"
                value={dpFocused && downPayment === 0 ? '' : downPayment}
                onChange={e => changeDownPayment(e.target.valueAsNumber || 0)}
                onFocus={(e) => { handleSliderStart(); setDpFocused(true); e.target.select(); }}
                onBlur={() => { handleSliderEnd(); setDpFocused(false); }}
                placeholder="0"
                inputMode="numeric"
                aria-label={t('calculators:mortgage.fields.downPayment')}
                className="w-20 flex-shrink-0 text-sm font-semibold bg-neutral-50 border border-neutral-200 rounded-lg p-2.5 text-center text-neutral-900 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
        </div>
    </div>
    );
};

export default DownPaymentField;
