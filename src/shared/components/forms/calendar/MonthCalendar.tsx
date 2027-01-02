import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addMonths, clampDay, dayAfterKey, isSameMonth, weeksOf } from '@/src/shared/utils/calendarDays';
import { useCalendarNames } from './useCalendarNames';

interface Props {
  /** The chosen day, yyyy-mm-dd, or '' */
  value: string;
  /** First and last day that can be chosen; the others are greyed out and the months stop there. */
  min: string;
  max: string;
  /** Where it opens when nothing is chosen; the first day otherwise. */
  openAt?: string;
  onPick: (day: string) => void;
  /** Esc: closed without choosing. */
  onDismiss: () => void;
  className?: string;
}

const NAV = 'flex h-11 w-11 items-center justify-center rounded-xl text-xl text-neutral-700 transition-colors hover:bg-neutral-100 aria-disabled:opacity-30';
const look = (chosen: boolean, open: boolean) => {
  if (chosen) return 'bg-primary font-bold text-white';
  return open ? 'font-medium text-neutral-900 hover:bg-blue-50' : 'cursor-not-allowed text-neutral-300';
};

/** One month to tap a day in. Arrow keys move by day and week, Page Up and Page Down by month. */
const MonthCalendar: React.FC<Props> = ({ value, min, max, openAt, onPick, onDismiss, className = '' }) => {
  const { t } = useTranslation('common');
  const { weekdays, monthLabel, dayLabel } = useCalendarNames();
  const panel = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(() => clampDay(value || openAt || min, min, max));
  // Focus goes along with the keys, but stays on the month buttons while those are used
  const follow = useRef(true);

  useEffect(() => { panel.current?.scrollIntoView?.({ block: 'nearest' }); }, []);
  useEffect(() => {
    if (follow.current) panel.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
  }, [at]);

  const move = (day: string, withFocus: boolean) => {
    follow.current = withFocus;
    setAt(clampDay(day, min, max));
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    // preventDefault: the dialog around it stays open on this Esc
    if (e.key === 'Escape') { e.preventDefault(); onDismiss(); }
  };
  const onDayKey = (e: React.KeyboardEvent) => {
    const next = dayAfterKey(at, e.key);
    if (next) { e.preventDefault(); move(next, true); }
  };

  return (
    <div ref={panel} role="group" aria-label={t('calendar.chooseDate', { defaultValue: 'Choose a date' })} onKeyDown={onKeyDown}
      className={`rounded-xl border border-neutral-200 bg-white p-1.5 shadow-sm sm:p-3 ${className}`}>
      <div className="flex items-center justify-between">
        <button type="button" className={NAV} aria-disabled={isSameMonth(at, min)} onClick={() => move(addMonths(at, -1), false)}
          aria-label={t('calendar.previousMonth', { defaultValue: 'Previous month' })}>‹</button>
        <p aria-live="polite" className="text-sm font-bold text-neutral-900">{monthLabel(at)}</p>
        <button type="button" className={NAV} aria-disabled={isSameMonth(at, max)} onClick={() => move(addMonths(at, 1), false)}
          aria-label={t('calendar.nextMonth', { defaultValue: 'Next month' })}>›</button>
      </div>
      <div aria-hidden className="grid grid-cols-7 py-1 text-center text-xs font-semibold text-neutral-500">
        {weekdays.map((name, index) => <span key={index}>{name}</span>)}
      </div>
      <div className="grid grid-cols-7" onKeyDown={onDayKey}>
        {weeksOf(at).flat().map((day, index) => {
          if (!day) return <span key={index} />;
          const open = day >= min && day <= max;
          return (
            <button key={index} type="button" disabled={!open} tabIndex={day === at ? 0 : -1} aria-pressed={day === value} aria-label={dayLabel(day)}
              onClick={() => onPick(day)} className={`h-11 rounded-xl text-sm tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${look(day === value, open)}`}>
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MonthCalendar;
