import { useTranslation } from 'react-i18next';
import { formatEur } from '@/src/features/financing';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';

/** EUR and date formatting in the reader's language. */
export function useFormat() {
  const { i18n } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  return {
    locale,
    eur: (n: number) => formatEur(n, locale),
    date: (iso: string | null | undefined) => (iso ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso)) : '—'),
    month: (iso: string) => new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(new Date(iso)),
  };
}
