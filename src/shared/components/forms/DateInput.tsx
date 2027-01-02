import React, { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { fromISODate, toISODate } from '@/src/shared/utils/dmyDate';
import { CalendarPopover } from './calendar/CalendarPopover';
import { useDmyDateInput } from './useDmyDateInput';

export interface DateInputProps {
  id?: string;
  /** yyyy-mm-dd, or '' */
  value: string;
  /** Given '' while the date is not complete. */
  onChange: (day: string) => void;
  /** First and last day, yyyy-mm-dd */
  min?: string;
  max?: string;
  className?: string;
  /** The form's own reason, shown before the field's own check. */
  error?: string;
  required?: boolean;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

const FIRST = '1900-01-01';
const LAST = '2099-12-31';
const dayOf = (iso?: string) => (iso ? new Date(`${iso}T00:00:00`) : undefined);

/**
 * A date as day, month, year, typed or picked from a calendar. The browser's own date
 * field follows the computer's settings and can put the month first, so we don't use it.
 * A form is not sent while the date is wrong.
 */
export const DateInput: React.FC<DateInputProps> = ({ id, value, onChange, min, max, className = '', error, required, disabled, 'aria-invalid': invalid, 'aria-describedby': describedBy, ...aria }) => {
  const { t } = useTranslation('common');
  const ownId = useId();
  const inputId = id ?? ownId;
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(() => fromISODate(value));
  // Half-typed text stays while the form holds ''; a value set from outside replaces it
  const sent = useRef(value);
  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setTyped(fromISODate(value));
  }, [value]);

  const change = (text: string) => {
    setTyped(text);
    const day = toISODate(text);
    if (day === sent.current) return;
    sent.current = day;
    onChange(day);
  };
  const { inputProps, error: shown } = useDmyDateInput(typed, change, { error, min: dayOf(min), max: dayOf(max) });
  const incomplete = typed !== '' && !toISODate(typed);
  const problem = shown ?? (incomplete ? t('validation.dateIncomplete', { defaultValue: 'Enter the date as dd/mm/yyyy' }) : '');
  useEffect(() => { input.current?.setCustomValidity(problem); }, [problem]);

  const close = () => { setOpen(false); input.current?.focus(); };

  return (
    <>
      <div ref={field} className="relative">
        <input {...inputProps} {...aria} ref={input} id={inputId} required={required} disabled={disabled}
          aria-invalid={shown || invalid ? true : undefined} aria-describedby={[shown && `${inputId}-date-error`, describedBy].filter(Boolean).join(' ') || undefined}
          className={`${className} min-h-[44px] !pr-10 ${shown ? '!border-red-400' : ''}`} />
        <button type="button" disabled={disabled} aria-expanded={open} onClick={() => setOpen(!open)} aria-label={t('calendar.chooseDate', { defaultValue: 'Choose a date' })}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50">
          <SoftIcon name="calendar" className="h-5 w-5" />
        </button>
      </div>
      {shown && <p id={`${inputId}-date-error`} role="alert" className="mt-1 text-sm text-red-600">{shown}</p>}
      {open && !disabled && (
        <CalendarPopover anchor={field} value={value} min={min ?? FIRST} max={max ?? LAST} onDismiss={() => setOpen(false)}
          onPick={(day) => { change(fromISODate(day)); close(); }} />
      )}
    </>
  );
};
