import { dateLocale } from '@/src/shared/utils/dateText';

/** "Dec 26, 2026", or a dash when there is no date. */
export const shortDate = (value?: string): string => {
  const date = new Date(value ?? '');
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString(dateLocale(), { year: 'numeric', month: 'short', day: 'numeric' });
};
