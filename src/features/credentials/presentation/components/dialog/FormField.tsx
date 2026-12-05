import React, { useId } from 'react';
import type { FieldProblem } from '../../../domain/credentialForm';
import FieldError from './FieldError';

export const LABEL = 'block text-xs font-semibold text-gray-700 mb-1.5 uppercase tracking-wider';
const BASE = 'w-full px-4 py-3 border rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';

interface Props extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  problem?: FieldProblem;
  required?: boolean;
}

/** A labelled text field of the credential form, red with its reason when it can't be saved. */
const FormField: React.FC<Props> = ({ label, value, onChange, problem, required, className = '', ...input }) => {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={onChange}
        aria-invalid={!!problem}
        aria-describedby={problem ? errorId : undefined}
        className={`${BASE} transition-all ${problem ? 'border-red-300 bg-red-50/30' : 'border-gray-200'} ${className}`}
        {...input}
      />
      <FieldError id={errorId} problem={problem} />
    </div>
  );
};

export default FormField;
