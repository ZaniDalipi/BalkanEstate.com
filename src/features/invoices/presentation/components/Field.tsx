import React, { useId } from 'react';
import { Input } from '@/src/shared/components/ui/Input';
import { DateField } from '@/src/shared/components/ui/DateField';
import type { Problem } from '../../domain/fields';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';

interface Props extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onValue: (value: string) => void;
  problem?: Problem;
  hint?: string;
}

/** One line to fill in, with its reason when it is not right. */
export const Field: React.FC<Props> = ({ onValue, problem, hint, ...input }) => {
  const texts = useInvoiceTexts();
  return <Input {...input} onChange={(event) => onValue(event.target.value)} error={texts.problem(problem)} helperText={hint} />;
};

/** The same for a day, as day, month, year. */
export const DayField: React.FC<Pick<Props, 'label' | 'value' | 'onValue' | 'problem' | 'hint' | 'disabled'> & { min: string; max: string }> = ({ onValue, problem, hint, ...field }) => {
  const texts = useInvoiceTexts();
  return <DateField {...field} onChange={onValue} error={texts.problem(problem)} helperText={hint} />;
};

/** The same with room for a few lines. */
export const TextField: React.FC<Pick<Props, 'label' | 'value' | 'onValue' | 'problem' | 'hint' | 'disabled'>> = ({ label, value, onValue, problem, hint, disabled }) => {
  const texts = useInvoiceTexts();
  const id = useId();
  const below = texts.problem(problem) ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>
      <textarea id={id} rows={3} value={value} disabled={disabled} onChange={(event) => onValue(event.target.value)} aria-invalid={!!problem} aria-describedby={below ? `${id}-below` : undefined}
        className={`w-full rounded-lg border px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-primary/20 sm:text-sm ${problem ? 'border-red-300' : 'border-gray-300'}`} />
      {below && <p id={`${id}-below`} role={problem ? 'alert' : undefined} className={`mt-1 text-sm ${problem ? 'text-red-600' : 'text-gray-500'}`}>{below}</p>}
    </div>
  );
};

/** A yes or no with a target big enough for a thumb. */
export const Tick: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }> = ({ label, checked, onChange, disabled }) => (
  <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-medium text-gray-800">
    <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="h-5 w-5 flex-shrink-0 rounded border-gray-300 text-primary focus:ring-primary" />
    {label}
  </label>
);
