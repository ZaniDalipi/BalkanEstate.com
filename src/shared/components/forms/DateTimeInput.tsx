import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { validateClockTime } from '@/src/shared/utils/validation';
import { ClockTimeInput } from './ClockTimeInput';
import { DateInput } from './DateInput';

interface DateTimeInputProps {
  id?: string;
  /** yyyy-mm-ddThh:mm in local time, or '' */
  value: string;
  /** Given '' while the date or the time is not complete. */
  onChange: (moment: string) => void;
  /** The time that goes with a newly chosen date. */
  defaultTime?: string;
  /** First day, yyyy-mm-dd */
  min?: string;
  className?: string;
  required?: boolean;
}

const split = (value: string) => ({ day: value.slice(0, 10), time: value.slice(11, 16) });
const join = ({ day, time }: { day: string; time: string }) => (day && time.length === 5 && validateClockTime(time).isValid ? `${day}T${time}` : '');

/** A date as day, month, year with a 24-hour time next to it. */
export const DateTimeInput: React.FC<DateTimeInputProps> = ({ id, value, onChange, defaultTime = '23:59', min, className, required }) => {
  const { t } = useTranslation('common');
  const [draft, setDraft] = useState(() => split(value));
  const sent = useRef(value);
  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setDraft(split(value));
  }, [value]);

  const change = (next: { day: string; time: string }) => {
    setDraft(next);
    sent.current = join(next);
    onChange(sent.current);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <div className="min-w-[9.5rem] flex-[2]">
        <DateInput id={id} value={draft.day} min={min} required={required} className={className} onChange={(day) => change({ day, time: draft.time || (day && defaultTime) })} />
      </div>
      <div className="min-w-[5rem] flex-1">
        <ClockTimeInput value={draft.time} className={`${className} min-h-[44px]`} aria-label={t('calendar.time', { defaultValue: 'Time' })} onChange={(time) => change({ ...draft, time })} />
      </div>
    </div>
  );
};
