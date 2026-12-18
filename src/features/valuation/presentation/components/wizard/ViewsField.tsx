import React from 'react';
import { useTranslation } from 'react-i18next';

const VIEWS = ['sea', 'lake', 'mountain', 'city', 'park', 'river'] as const;
const LABELS: Record<(typeof VIEWS)[number], string> = { sea: 'Sea', lake: 'Lake', mountain: 'Mountains', city: 'City', park: 'Park', river: 'River' };

/** Views: null means "not answered", [] means "no particular view". */
export const ViewsField: React.FC<{ value: string[] | null; onChange: (v: string[] | null) => void }> = ({ value, onChange }) => {
  const { t } = useTranslation('valuation');
  const toggle = (v: string) => {
    const current = value ?? [];
    onChange(current.includes(v) ? current.filter((x) => x !== v) : [...current, v]);
  };
  const chip = (on: boolean) =>
    `min-h-[44px] rounded-full px-4 text-sm font-semibold ring-1 transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
      on ? 'bg-primary text-white ring-primary' : 'bg-white/70 text-neutral-700 ring-slate-900/10 hover:bg-white'}`;
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-neutral-800">{t('v2.fields.views', 'Views')}</legend>
      <div className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <button key={v} type="button" aria-pressed={!!value?.includes(v)} onClick={() => toggle(v)} className={chip(!!value?.includes(v))}>
            {t(`v2.views.${v}`, LABELS[v])}
          </button>
        ))}
        <button type="button" aria-pressed={value !== null && value.length === 0} onClick={() => onChange([])} className={chip(value !== null && value.length === 0)}>
          {t('v2.views.none', 'No particular view')}
        </button>
        <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={chip(value === null)}>
          {t('v2.common.unknown', "Don't know")}
        </button>
      </div>
    </fieldset>
  );
};
