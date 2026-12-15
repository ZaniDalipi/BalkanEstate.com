import React from 'react';
import { useTranslation } from 'react-i18next';
import { WIZARD_STEPS } from '../../../domain/wizard';

const LABELS: Record<string, string> = { location: 'Location', type: 'Property type', details: 'Details', intent: 'Your plans' };

export const WizardStepper: React.FC<{ index: number; onGoTo: (i: number) => void }> = ({ index, onGoTo }) => {
  const { t } = useTranslation('valuation');
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label={t('v2.wizard.progress', 'Valuation steps')}>
      {WIZARD_STEPS.map((s, i) => {
        const done = i < index;
        const current = i === index;
        return (
          <li key={s}>
            <button type="button" onClick={() => onGoTo(i)} disabled={!done} aria-current={current ? 'step' : undefined}
              className="flex min-h-[44px] w-full flex-col items-start gap-1.5 text-left disabled:cursor-default">
              <span className={`h-1.5 w-full rounded-full transition-colors motion-reduce:transition-none ${done || current ? 'bg-primary' : 'bg-slate-200'}`} />
              <span className={`text-xs font-semibold ${current ? 'text-primary' : done ? 'text-neutral-700' : 'text-neutral-400'}`}>
                {t(`v2.steps.${s}`, LABELS[s])}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
};
