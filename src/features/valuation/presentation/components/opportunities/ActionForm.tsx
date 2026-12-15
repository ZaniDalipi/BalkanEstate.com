import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ACTION_FIELDS, toPayload, validateAction, type ActionField, type ActionValues } from '../../../domain/referralActions';
import { TextField } from '../wizard/fields';
import { GLASS_BUTTON, PRIMARY_BUTTON } from '../styles';
import { ACTION_LABELS } from './statusLabels';

const FIELD_LABELS: Record<ActionField, string> = {
  consultationAt: 'Date and time (YYYY-MM-DD HH:MM)', listingId: 'Listing ID', salePrice: 'Sale price (€)', saleDate: 'Sale date (YYYY-MM-DD)',
  reason: 'What is the problem?', method: 'How did you contact them? (optional)',
};

interface Props { action: string; busy: boolean; onCancel: () => void; onSubmit: (payload: Record<string, string>) => void }

/** The details one step needs before it can be recorded. */
export const ActionForm: React.FC<Props> = ({ action, busy, onCancel, onSubmit }) => {
  const { t } = useTranslation('valuation');
  const [values, setValues] = useState<ActionValues>({});
  const [error, setError] = useState<{ field: ActionField; text: string } | null>(null);
  const fields = ACTION_FIELDS[action] ?? [];
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateAction(action, values, new Date());
    if (problem) { setError({ field: problem.field, text: t(problem.key, problem.fallback) }); return; }
    onSubmit(toPayload(values));
  };
  return (
    <form onSubmit={submit} className="mt-3 space-y-3 rounded-2xl bg-white/60 p-3 ring-1 ring-slate-900/5" noValidate>
      {fields.map((f) => (
        <TextField key={f} label={t(`v2.opportunities.fields.${f}`, FIELD_LABELS[f])} value={values[f] ?? ''} error={error?.field === f ? error.text : null}
          inputMode={f === 'salePrice' ? 'decimal' : 'text'} onChange={(v) => { setValues((s) => ({ ...s, [f]: v })); setError(null); }} />
      ))}
      <div className="flex justify-end gap-2">
        <button type="button" className={GLASS_BUTTON} onClick={onCancel}>{t('v2.common.cancel', 'Cancel')}</button>
        <button type="submit" className={PRIMARY_BUTTON} disabled={busy} aria-busy={busy}>{t(`v2.opportunities.actions.${action}`, ACTION_LABELS[action] ?? action)}</button>
      </div>
    </form>
  );
};
