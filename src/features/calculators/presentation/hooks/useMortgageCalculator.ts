import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getMortgageProfile } from '../../domain/mortgageProfiles';
import {
  amountStepFor, loanBreakdown, monthlyRepayment, normaliseRateInput, rateInputProblem,
} from '../../domain/mortgageMath';

export type DownPaymentType = 'percent' | 'amount';

/** Loan terms offered, trimmed to what the selected market allows. */
const TERM_PRESETS = [15, 20, 25, 30, 35];

/**
 * The mortgage calculator's state: deposit (as % or €), rate, term and the
 * repayment figures derived from them. Defaults follow the selected market and
 * are re-seeded when the country changes.
 */
export function useMortgageCalculator(propertyPrice: number, country: string) {
  const profile = useMemo(() => getMortgageProfile(country), [country]);

  const [downPayment, setDownPayment] = useState(profile.defaultDownPaymentPercent);
  const [downPaymentType, setDownPaymentType] = useState<DownPaymentType>('percent');
  // Rate is string-backed so the field can be empty while editing (no sticky 0)
  // and accepts decimals cleanly.
  const [rateInput, setRateInput] = useState<string>(String(profile.typicalRate));
  const [rateProblem, setRateProblem] = useState<'required' | 'range' | null>(null);
  const [loanTerm, setLoanTerm] = useState(profile.defaultTermYears);
  const [isSliderActive, setIsSliderActive] = useState(false);

  const interestRate = parseFloat(rateInput);
  const effectiveRate = Number.isFinite(interestRate) && interestRate > 0 ? interestRate : 0;

  const termOptions = useMemo(() => TERM_PRESETS.filter(term => term <= profile.maxTermYears), [profile]);

  useEffect(() => {
    setDownPayment(profile.defaultDownPaymentPercent);
    setDownPaymentType('percent');
    setRateInput(String(profile.typicalRate));
    setRateProblem(null);
    setLoanTerm(profile.defaultTermYears);
  }, [profile]);

  // The "active" flag drives the thumb's enlarged look; it lingers briefly after release.
  const restTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleSliderStart = useCallback(() => {
    if (restTimer.current) clearTimeout(restTimer.current);
    setIsSliderActive(true);
  }, []);
  const handleSliderEnd = useCallback(() => {
    if (restTimer.current) clearTimeout(restTimer.current);
    restTimer.current = setTimeout(() => setIsSliderActive(false), 800);
  }, []);
  useEffect(() => () => { if (restTimer.current) clearTimeout(restTimer.current); }, []);

  const downPaymentAmount = downPaymentType === 'percent' ? propertyPrice * (downPayment / 100) : downPayment;

  // Slider range: 0–100 in percent mode, 0–price in € mode. A missing price never
  // divides by zero (which used to surface as "NaN €").
  const sliderMax = downPaymentType === 'percent' ? 100 : Math.max(0, propertyPrice);
  const sliderStep = downPaymentType === 'percent' ? 1 : amountStepFor(propertyPrice);
  const sliderPercent = sliderMax > 0 && Number.isFinite(downPayment)
    ? Math.min(100, Math.max(0, (downPayment / sliderMax) * 100))
    : 0;

  // Both modes measure the same thing — a share of the price.
  const depositShare = propertyPrice > 0
    ? (downPaymentAmount / propertyPrice) * 100
    : (downPaymentType === 'percent' ? downPayment : 0);

  // Derived, not stored: an effect + setState would cost a second render per drag step.
  const monthlyPayment = useMemo(
    () => monthlyRepayment(propertyPrice - downPaymentAmount, effectiveRate, loanTerm),
    [propertyPrice, downPaymentAmount, effectiveRate, loanTerm],
  );
  const breakdown = useMemo(
    () => loanBreakdown(propertyPrice, downPaymentAmount, monthlyPayment, loanTerm),
    [propertyPrice, downPaymentAmount, monthlyPayment, loanTerm],
  );

  const changeDownPayment = (value: number) => {
    const max = downPaymentType === 'percent' ? 100 : Math.max(0, propertyPrice);
    setDownPayment(Math.max(0, Math.min(max, value)));
  };

  const changeDownPaymentType = (type: DownPaymentType) => {
    setDownPaymentType(type);
    // Keep the same deposit in the other unit; with no price there is no percentage.
    if (type === 'percent') setDownPayment(propertyPrice > 0 ? Math.round((downPaymentAmount / propertyPrice) * 100) : 0);
    else setDownPayment(Math.round(downPaymentAmount) || 0);
  };

  const changeRate = (typed: string) => {
    const value = normaliseRateInput(typed);
    if (value === null) return;
    setRateInput(value);
    setRateProblem(rateInputProblem(value));
  };

  /** Leaving an empty rate field puts 0 back. */
  const blurRate = () => { if (rateInput.trim() === '' || rateInput === '.') setRateInput('0'); };

  return {
    profile, termOptions, loanTerm, setLoanTerm,
    downPayment, setDownPayment, downPaymentType, downPaymentAmount, changeDownPayment, changeDownPaymentType,
    sliderMax, sliderStep, sliderPercent, depositShare, isSliderActive, handleSliderStart, handleSliderEnd,
    rateInput, rateProblem, changeRate, blurRate,
    monthlyPayment, breakdown,
  };
}

export type MortgageCalculatorState = ReturnType<typeof useMortgageCalculator>;
