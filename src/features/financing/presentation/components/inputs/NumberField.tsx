import React, { useId } from 'react';
import type { FieldError } from '../../../domain/validation';
import { useErrorText } from '../../hooks/useErrorText';

interface NumberFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: FieldError;
  /** Shown inside the field, e.g. "€", "%" or "years". */
  suffix?: string;
  inputMode?: 'decimal' | 'numeric';
  placeholder?: string;
  /** Visually hide the label (it stays for screen readers). */
  hideLabel?: boolean;
  className?: string;
}

/**
 * Text input for numbers in any local notation ("3,2", "132.000"); parsing
 * happens in the domain. The error is announced next to the field.
 */
const NumberField: React.FC<NumberFieldProps> = ({
  label, value, onChange, hint, error, suffix, inputMode = 'decimal', placeholder, hideLabel, className,
}) => {
  const id = useId();
  const errorText = useErrorText();
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'block text-sm font-semibold text-neutral-800 mb-1'}>
        {label}
      </label>
      {hint && <p id={`${id}-hint`} className="text-xs text-neutral-600 mb-1.5">{hint}</p>}
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full min-h-[44px] rounded-xl border bg-white px-3 ${suffix ? 'pr-16' : ''} text-base font-semibold tabular-nums text-neutral-900 focus:outline-none focus-visible:ring-2 transition-colors ${
            error ? 'border-red-400 focus-visible:ring-red-200' : 'border-neutral-300 focus-visible:ring-primary/30 focus:border-primary'
          }`}
        />
        {suffix && (
          <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-neutral-600">
            {suffix}
          </span>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs font-medium text-red-700">{errorText(error)}</p>
      )}
    </div>
  );
};

export default NumberField;
