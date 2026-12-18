import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { GLASS_FIELD, GLASS_FIELD_ERROR, GLASS_FIELD_OK, SEGMENT_ON, SEGMENT_OFF, SEGMENT_OPTION, SEGMENT_TRACK } from '../styles';
import type { TriState } from '../../../domain/wizard';

interface FieldShellProps { label: string; hint?: string; error?: string | null; children: (id: string, describedBy?: string) => React.ReactNode }

export const FieldShell: React.FC<FieldShellProps> = ({ label, hint, error, children }) => {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-800">{label}</label>
      {children(id, describedBy)}
      {hint && !error && <p id={`${id}-hint`} className="text-xs text-neutral-500">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
};

interface TextFieldProps {
  label: string; value: string; onChange: (v: string) => void; hint?: string; error?: string | null;
  inputMode?: 'decimal' | 'numeric' | 'text'; placeholder?: string; suffix?: string; autoComplete?: string;
}

export const TextField: React.FC<TextFieldProps> = ({ label, value, onChange, hint, error, inputMode = 'text', placeholder, suffix, autoComplete = 'off' }) => (
  <FieldShell label={label} hint={hint} error={error}>
    {(id, describedBy) => (
      <div className="relative">
        <input
          id={id} value={value} onChange={(e) => onChange(e.target.value)} inputMode={inputMode} placeholder={placeholder}
          autoComplete={autoComplete} aria-invalid={!!error} aria-describedby={describedBy}
          className={`${GLASS_FIELD} ${error ? GLASS_FIELD_ERROR : GLASS_FIELD_OK} ${suffix ? 'pr-12' : ''}`}
        />
        {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-neutral-500">{suffix}</span>}
      </div>
    )}
  </FieldShell>
);

interface SelectFieldProps { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; error?: string | null; hint?: string; disabled?: boolean }

export const SelectField: React.FC<SelectFieldProps> = ({ label, value, onChange, options, error, hint, disabled }) => (
  <FieldShell label={label} error={error} hint={hint}>
    {(id, describedBy) => (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={describedBy} disabled={disabled}
        className={`${GLASS_FIELD} ${error ? GLASS_FIELD_ERROR : GLASS_FIELD_OK} disabled:cursor-not-allowed disabled:opacity-60`}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    )}
  </FieldShell>
);

/** Yes / No / Don't know — "unknown" is a first-class answer, never read as "no". */
export const TriStateField: React.FC<{ label: string; value: TriState; onChange: (v: TriState) => void }> = ({ label, value, onChange }) => {
  const { t } = useTranslation('valuation');
  const options: { v: TriState; text: string }[] = [
    { v: true, text: t('v2.common.yes', 'Yes') }, { v: false, text: t('v2.common.no', 'No') }, { v: null, text: t('v2.common.unknown', "Don't know") },
  ];
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-semibold text-neutral-800">{label}</legend>
      <div className={`grid grid-cols-3 gap-1 ${SEGMENT_TRACK}`}>
        {options.map((o) => (
          <button key={String(o.v)} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)}
            className={`${SEGMENT_OPTION} ${value === o.v ? SEGMENT_ON : SEGMENT_OFF}`}>{o.text}</button>
        ))}
      </div>
    </fieldset>
  );
};
