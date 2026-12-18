import React from 'react';
import { useTranslation } from 'react-i18next';

export const INTENTS = ['curious', 'considering', 'within-12-months', 'within-6-months', 'within-3-months', 'ready', 'professional-valuation'] as const;
export const INTENT_LABELS: Record<(typeof INTENTS)[number], string> = {
  curious: 'Just curious', considering: 'Considering selling', 'within-12-months': 'Selling within 12 months',
  'within-6-months': 'Selling within 6 months', 'within-3-months': 'Selling within 3 months', ready: 'Ready to sell now',
  'professional-valuation': 'I need a professional valuation',
};

/** Optional. It never changes the estimate; it only helps us suggest what comes next. */
export const IntentStep: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => {
  const { t } = useTranslation('valuation');
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-neutral-800">{t('v2.intent.question', 'Are you thinking about selling? (optional)')}</legend>
      <p className="text-xs text-neutral-600">{t('v2.intent.noEffect', 'Your answer does not change the estimate, and you will see your result without leaving any contact details.')}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {INTENTS.map((i) => (
          <button key={i} type="button" aria-pressed={value === i} onClick={() => onChange(value === i ? '' : i)}
            className={`min-h-[48px] rounded-2xl px-4 text-left text-sm font-semibold ring-1 transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
              value === i ? 'bg-primary/10 text-primary ring-primary' : 'bg-white/70 text-neutral-800 ring-slate-900/10 hover:bg-white'}`}>
            {t(`v2.intents.${i}`, INTENT_LABELS[i])}
          </button>
        ))}
      </div>
    </fieldset>
  );
};
