import React, { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import TouchSlider, { TONE_GOOD, TONE_WARN } from '@/src/features/calculators/presentation/components/TouchSlider';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Verdict } from '../../../domain/rentVsBuy';

/** Horizon the "planning to stay" slider covers, in years. */
const STAY_MIN = 1;
const STAY_MAX = 30;

/**
 * The horizon slider is coloured by outcome: a short stay favours renting
 * (amber), a long one favours owning (green), and the crossover is exactly the
 * break-even year the results panel names. The ramp is positional, so the
 * colour under the thumb answers "does staying this long pay off?".
 */
const STAY_RAMP =
  'linear-gradient(90deg, #F97316 0%, #F59E0B 20%, #FACC15 38%, #A3E635 55%, #22C55E 72%, #059669 100%)';

interface StayHorizonProps {
  planningToStay: number;
  onChange: (years: number) => void;
  verdict: Verdict | null;
  breakEvenYear?: number;
}

/** The "planning to stay" slider, coloured by the verdict, with the break-even year marked. */
const StayHorizon: React.FC<StayHorizonProps> = ({ planningToStay, onChange, verdict, breakEvenYear }) => {
  const { t } = useTranslation(['calculators']);

  // Thumb, headline and glow take the verdict's colour, so the slider and the
  // "cheaper to Buy/Rent" result below it never disagree. Results are debounced,
  // so hold the last verdict while a recalculation is in flight rather than
  // flashing back to the neutral colour mid-drag.
  const lastDecision = useRef<'Buy' | 'Rent'>('Rent');
  if (verdict) lastDecision.current = verdict.decision;
  const decision = verdict?.decision ?? lastDecision.current;
  const stayTone = useMemo(
    () => ({ ...(decision === 'Buy' ? TONE_GOOD : TONE_WARN), ramp: STAY_RAMP }),
    [decision],
  );

  // Break-even is only known once it falls inside the chosen horizon; when it
  // does, mark it on the track so the crossover has a position, not just a number.
  const stayTicks = useMemo(() => {
    const year = breakEvenYear;
    if (!year || year < STAY_MIN || year > STAY_MAX) return undefined;
    return [{
      percent: ((year - STAY_MIN) / (STAY_MAX - STAY_MIN)) * 100,
      title: `${t('calculators:rentVsBuy.results.breakEvenPoint')}: ${year} ${t('calculators:rentVsBuy.fields.years')}`,
    }];
  }, [breakEvenYear, t]);

  return (
  <div>
    <div className="flex justify-between items-baseline mb-2">
      <label className="text-xs font-semibold text-neutral-700">
        {t('calculators:rentVsBuy.fields.planningToStay')}
      </label>
      {/* Reads in the verdict's colour, matching the track under it.
          The permanent pulse was dropped: it competed with the drag. */}
      <span
        className="text-lg font-bold tabular-nums transition-colors duration-300"
        style={{ color: stayTone.accent }}
      >
        {planningToStay} {t('calculators:rentVsBuy.fields.years')}
      </span>
    </div>

    <TouchSlider
      id="planning-to-stay"
      value={planningToStay}
      min={STAY_MIN}
      max={STAY_MAX}
      step={1}
      onChange={onChange}
      tone={stayTone}
      ticks={stayTicks}
      ariaLabel={t('calculators:rentVsBuy.fields.planningToStay')}
      valueText={`${planningToStay} ${t('calculators:rentVsBuy.fields.years')}`}
      icon={<SoftIcon name="home" className="w-4 h-4" />}
    />

    {/* Year markers */}
    <div className="flex justify-between px-1 mt-1">
      {[1, 10, 20, 30].map(year => (
        <span
          key={year}
          className="text-[10px] font-semibold transition-colors duration-300"
          style={{ color: planningToStay >= year ? stayTone.accent : '#A3A3A3' }}
        >
          {year}y
        </span>
      ))}
    </div>
  </div>
  );
};

export default StayHorizon;
