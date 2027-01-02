import i18n from 'i18next';
import { formatDMY } from './dmyDate';
import { toIntlLocale } from './intlLocale';

/**
 * The locale to write dates in: the site's language, always day, month, year.
 * Never leave it out or use 'en-US': then the month comes first.
 */
export const dateLocale = (): string => toIntlLocale(i18n.language);

type Moment = Date | string | number;

/** "16/01/2027, 14:30", in the viewer's time. */
export const formatDMYTime = (moment: Moment): string => {
  const date = new Date(moment);
  if (Number.isNaN(date.getTime())) return '';
  return `${formatDMY(date)}, ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

/** "2027-01-16T14:30" in the viewer's time, for a date and time field; '' when there is none. */
export const toLocalMoment = (moment: Moment | undefined): string => {
  const text = moment ? formatDMYTime(moment) : '';
  const parts = /^(\d\d)\/(\d\d)\/(\d{4}), (.+)$/.exec(text);
  return parts ? `${parts[3]}-${parts[2]}-${parts[1]}T${parts[4]}` : '';
};
