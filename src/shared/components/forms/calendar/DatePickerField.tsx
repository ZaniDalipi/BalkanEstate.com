import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import LabelledControl from '../LabelledControl';
import MonthCalendar from './MonthCalendar';
import { useCalendarNames } from './useCalendarNames';

interface Props {
  label: string;
  /** yyyy-mm-dd, or '' */
  value: string;
  onChange: (day: string) => void;
  /** First and last day that can be chosen, yyyy-mm-dd */
  min: string;
  max: string;
  error?: string;
  disabled?: boolean;
  /** Placed on the open calendar, e.g. to give it the whole width of the form's grid. */
  calendarClassName?: string;
}

/**
 * A date chosen from a calendar and never typed, so an impossible one ("0020")
 * cannot be entered. The calendar opens in place, as a sibling of the field.
 */
const DatePickerField: React.FC<Props> = ({ label, value, onChange, min, max, error, disabled = false, calendarClassName }) => {
  const { t } = useTranslation('common');
  const { dayLabel } = useCalendarNames();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const shown = value ? dayLabel(value) : t('calendar.chooseDate', { defaultValue: 'Choose a date' });

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <>
      <LabelledControl label={label} error={error}>
        {({ className, ...control }) => (
          <button {...control} ref={trigger} type="button" disabled={disabled} aria-expanded={open} aria-label={`${label} ${shown}`} onClick={() => setOpen(!open)}
            className={`${className} flex items-center justify-between gap-2 text-left`}>
            <span className={`truncate ${value ? '' : 'text-neutral-600'}`}>{shown}</span>
            <SoftIcon name="calendar" className="h-5 w-5 flex-shrink-0" />
          </button>
        )}
      </LabelledControl>
      {open && !disabled && (
        <MonthCalendar value={value} min={min} max={max} onDismiss={close} className={calendarClassName}
          onPick={(day) => { onChange(day); close(); }} />
      )}
    </>
  );
};

export default DatePickerField;
