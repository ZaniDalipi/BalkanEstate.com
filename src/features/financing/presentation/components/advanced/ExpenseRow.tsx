import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import NumberField from '../inputs/NumberField';
import { EXPENSE_LABELS, TIMING_LABELS } from './expenseLabels';
import type { ExpenseFormRow } from '../../../domain/advancedForms';
import type { ExpenseTiming } from '../../../domain/expenses';
import type { FieldError } from '../../../domain/validation';

const TIMINGS: ExpenseTiming[] = ['upfront', 'financed', 'monthly', 'annual'];

interface ExpenseRowProps {
  row: ExpenseFormRow;
  onChange: (row: ExpenseFormRow) => void;
  error?: FieldError;
  disabledReason?: string;
}

const ExpenseRow: React.FC<ExpenseRowProps> = ({ row, onChange, error, disabledReason }) => {
  const { t } = useTranslation('calculators');
  const id = useId();
  const name = t(`financing.expenses.items.${row.id}`, { defaultValue: EXPENSE_LABELS[row.id] });
  return (
    <li className="py-2">
      <label className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-neutral-900">
        <input
          type="checkbox"
          className="h-5 w-5 rounded border-neutral-400 text-primary focus-visible:ring-2 focus-visible:ring-primary/40"
          checked={row.enabled}
          disabled={!!disabledReason}
          onChange={(e) => onChange({ ...row, enabled: e.target.checked })}
        />
        {name}
      </label>
      {disabledReason && <p className="ml-8 text-xs text-neutral-700">{disabledReason}</p>}
      {row.enabled && !disabledReason && (
        <div className="ml-8 mt-1 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
          <NumberField
            label={t('financing.expenses.amount', { name, defaultValue: 'Amount for {{name}}' })}
            hideLabel
            value={row.text}
            onChange={(text) => onChange({ ...row, text })}
            error={error}
            suffix={row.unit === 'pct' ? '%' : '€'}
          />
          <button
            type="button"
            onClick={() => onChange({ ...row, unit: row.unit === 'pct' ? 'eur' : 'pct' })}
            className="min-h-[44px] rounded-xl border border-neutral-300 px-3 text-sm font-semibold text-neutral-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {row.unit === 'pct'
              ? t('financing.expenses.useEur', { defaultValue: 'Enter in €' })
              : t('financing.expenses.usePct', { defaultValue: 'Enter in %' })}
          </button>
          <label htmlFor={`${id}-timing`} className="sr-only">{t('financing.expenses.timing', { defaultValue: 'When it is paid' })}</label>
          <select
            id={`${id}-timing`}
            value={row.timing}
            onChange={(e) => onChange({ ...row, timing: e.target.value as ExpenseTiming })}
            className="min-h-[44px] rounded-xl border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            {TIMINGS.map((tm) => <option key={tm} value={tm}>{t(`financing.expenses.timings.${tm}`, { defaultValue: TIMING_LABELS[tm] })}</option>)}
          </select>
        </div>
      )}
    </li>
  );
};

export default ExpenseRow;
