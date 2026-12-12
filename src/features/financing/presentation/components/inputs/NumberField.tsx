import React, { useId, useState } from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { FieldError } from '../../../domain/validation';
import { useErrorText } from '../../hooks/useErrorText';
import { FIELD_LABEL, GLASS_FIELD, GLASS_FIELD_ERROR, GLASS_FIELD_OK } from '../glassStyles';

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
  icon?: SoftIconName;
  /** Placed at the end of the label row, e.g. a unit switch. */
  aside?: React.ReactNode;
  /** How the value reads while the field is not being edited, e.g. "132,000". */
  display?: (raw: string) => string;
}

/**
 * Text input for numbers in any local notation ("3,2", "132.000"); parsing
 * happens in the domain. The error is announced next to the field.
 */
const NumberField: React.FC<NumberFieldProps> = ({
  label, value, onChange, hint, error, suffix, inputMode = 'decimal', placeholder, hideLabel, className, icon, aside, display,
}) => {
  const id = useId();
  const errorText = useErrorText();
  const [editing, setEditing] = useState(false);
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
  const shown = display && !editing ? display(value) : value;
  return (
    <div className={className}>
      <div className={hideLabel ? 'sr-only' : 'mb-2 flex items-start justify-between gap-3'}>
        <div className="min-w-0">
          <label htmlFor={id} className={FIELD_LABEL}>
            {icon && <SoftIcon name={icon} className="h-6 w-6 flex-shrink-0" />}
            {label}
          </label>
          {hint && <p id={`${id}-hint`} className="mt-0.5 text-[13px] leading-snug text-neutral-600">{hint}</p>}
        </div>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          value={shown}
          placeholder={placeholder}
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${GLASS_FIELD} ${suffix ? 'pr-16' : ''} text-lg font-semibold tabular-nums ${error ? GLASS_FIELD_ERROR : GLASS_FIELD_OK}`}
        />
        {suffix && (
          <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-neutral-500">
            {suffix}
          </span>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-medium text-red-700">{errorText(error)}</p>
      )}
    </div>
  );
};

export default NumberField;
