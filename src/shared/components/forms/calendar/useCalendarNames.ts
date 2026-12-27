import { useTranslation } from 'react-i18next';
import { fromISODate } from '@/src/shared/utils/dmyDate';
import { monthOf, weekdayOf } from '@/src/shared/utils/calendarDays';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Month and weekday names from our own texts: browsers know no Albanian, Bosnian or Macedonian ones. */
export function useCalendarNames() {
  const { t } = useTranslation('common');
  const weekday = (index: number) => t(`calendar.weekdays.${index}`, { defaultValue: WEEKDAYS[index] });
  return {
    weekdays: WEEKDAYS.map((_, index) => weekday(index)),
    /** "December 2026" */
    monthLabel: (day: string) => {
      const { year, month } = monthOf(day);
      return `${t(`calendar.months.${month}`, { defaultValue: MONTHS[month] })} ${year}`;
    },
    /** "Tue, 29/12/2026" */
    dayLabel: (day: string) => `${weekday(weekdayOf(day))}, ${fromISODate(day)}`,
  };
}
