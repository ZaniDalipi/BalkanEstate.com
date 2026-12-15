import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { STEP_ACTIVE, STEP_INACTIVE } from './filterStyles';

interface Props {
  steps: (number | null)[];
  value: number | null | undefined;
  onPick: (n: number | null) => void;
  icon: 'bed' | 'bath';
  variant: 'compact' | 'full';
}

const SHAPE = {
  compact: 'flex-shrink-0 h-7 px-2.5 rounded-lg text-[11px] font-semibold border transition-all',
  full: 'flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-all',
};

/** "Any / 3+ / 4+ …" steps for bedrooms or bathrooms; Any is null. */
const CountStepChips: React.FC<Props> = ({ steps, value, onPick, icon, variant }) => {
  const { t } = useTranslation(['common']);
  const glyph = <SoftIcon name={icon} className="inline-block w-4 h-4 ml-1 align-[-3px]" />;
  return (
    <>
      {steps.map(n => {
        const isActive = (value ?? null) === n;
        return (
          <button
            key={n ?? 'any'}
            type="button"
            onClick={() => onPick(n)}
            className={`${SHAPE[variant]} ${isActive ? STEP_ACTIVE : STEP_INACTIVE}`}
          >
            {variant === 'compact'
              ? <>{n === null ? t('common:any', 'Any') : `${n}+`}{glyph}</>
              : n === null ? t('common:any', 'Any') : <>{n}+{glyph}</>}
          </button>
        );
      })}
    </>
  );
};

export default CountStepChips;
