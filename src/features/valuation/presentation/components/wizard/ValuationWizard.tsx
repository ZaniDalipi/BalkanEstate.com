import React from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useWizard } from '../../hooks/useWizard';
import type { WizardDraft } from '../../../domain/wizard';
import { GLASS_BUTTON, GLASS_SHELL, PRIMARY_BUTTON } from '../styles';
import { WizardStepper } from './WizardStepper';
import { LocationStep } from './LocationStep';
import { TypeStep } from './TypeStep';
import { DetailsStep } from './DetailsStep';
import { IntentStep } from './IntentStep';

interface Props {
  markets: string[];
  submitting: boolean;
  submitError: string | null;
  onSubmit: (draft: WizardDraft) => void;
}

export const ValuationWizard: React.FC<Props> = ({ markets, submitting, submitError, onSubmit }) => {
  const { t } = useTranslation('valuation');
  const reduce = useReducedMotion();
  const w = useWizard(markets.length === 1 ? { countryCode: markets[0] } : {});

  const primary = () => {
    if (!w.next()) return;
    if (w.isLast) onSubmit(w.draft);
  };

  return (
    <form className={`${GLASS_SHELL} space-y-5 p-4 sm:space-y-6 sm:p-8`} aria-label={t('v2.wizard.label', 'Property valuation')}
      onSubmit={(e) => { e.preventDefault(); primary(); }} noValidate>
      <WizardStepper index={w.index} onGoTo={w.goTo} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={w.step} initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -16 }} transition={{ duration: reduce ? 0 : 0.2 }}>
          {w.step === 'location' && <LocationStep draft={w.draft} update={w.update} error={w.error} markets={markets} />}
          {w.step === 'type' && <TypeStep value={w.draft.propertyType} onChange={(propertyType) => w.update({ propertyType })} error={w.error} />}
          {w.step === 'details' && <DetailsStep draft={w.draft} update={w.update} error={w.error} />}
          {w.step === 'intent' && <IntentStep value={w.draft.sellingIntent} onChange={(sellingIntent) => w.update({ sellingIntent })} />}
        </motion.div>
      </AnimatePresence>
      {submitError && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{submitError}</p>}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        {w.index > 0 ? (
          <button type="button" onClick={w.back} className={`${GLASS_BUTTON} w-full sm:w-auto`}>{t('v2.wizard.back', 'Back')}</button>
        ) : null}
        <button type="submit" disabled={submitting} className={`${PRIMARY_BUTTON} w-full sm:ml-auto sm:w-auto`} aria-busy={submitting}>
          {w.isLast
            ? (submitting ? t('v2.wizard.calculating', 'Calculating…') : t('v2.wizard.submit', 'See my estimate'))
            : t('v2.wizard.next', 'Continue')}
        </button>
      </div>
    </form>
  );
};
