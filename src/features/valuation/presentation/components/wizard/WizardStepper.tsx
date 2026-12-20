import React from 'react';
import { useTranslation } from 'react-i18next';
import { WIZARD_STEPS } from '../../../domain/wizard';

const LABELS: Record<string, string> = { location: 'Location', type: 'Property type', details: 'Details', intent: 'Your plans' };

/** Numbered steps joined by a line; finished steps show a tick and can be revisited. */
export const WizardStepper: React.FC<{ index: number; onGoTo: (i: number) => void }> = ({ index, onGoTo }) => {
  const { t } = useTranslation('valuation');
  return (
    <ol className="flex items-start" aria-label={t('v2.wizard.progress', 'Valuation steps')}>
      {WIZARD_STEPS.map((s, i) => {
        const done = i < index;
        const current = i === index;
        return (
          <li key={s} className="relative flex flex-1 justify-center">
            {i > 0 && (
              <span aria-hidden className={`absolute right-[calc(50%+23px)] top-[17px] h-0.5 w-[calc(100%-46px)] sm:right-[calc(50%+27px)] sm:top-[20px] sm:w-[calc(100%-54px)] rounded-full transition-colors duration-300 motion-reduce:transition-none ${i <= index ? 'bg-primary' : 'bg-slate-200'}`} />
            )}
            <button type="button" onClick={() => onGoTo(i)} disabled={!done} aria-current={current ? 'step' : undefined}
              className="relative flex min-h-[44px] flex-col items-center gap-2 rounded-xl px-1 disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
              <span className={`flex h-9 w-9 sm:h-[42px] sm:w-[42px] items-center justify-center rounded-full text-sm font-bold transition-[background-color,box-shadow,color] duration-300 motion-reduce:transition-none ${
                current ? 'bg-primary text-white shadow-[0_0_0_6px_rgba(37,99,235,0.15)]'
                  : done ? 'bg-primary text-white' : 'bg-white/80 text-neutral-400 shadow-[inset_0_1px_0_rgba(255,255,255,1)] ring-1 ring-inset ring-slate-200 backdrop-blur'}`}>
                {done ? (
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden><path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z" clipRule="evenodd" /></svg>
                ) : i + 1}
              </span>
              <span className={`text-center text-[11px] font-semibold leading-tight sm:text-xs ${current ? 'text-primary' : done ? 'text-neutral-700' : 'text-neutral-400'}`}>
                {t(`v2.steps.${s}`, LABELS[s])}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
};
