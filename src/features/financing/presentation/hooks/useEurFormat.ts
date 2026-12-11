import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import { formatEur, formatPercent } from '../../domain/eurFormat';
import { parseLocaleNumber } from '../../domain/numberParsing';

export interface EurFormatter {
  locale: string;
  /** Whole euros, for overview figures. */
  eur: (v: number) => string;
  /** Euros and cents, for instalments and detailed rows. */
  eur2: (v: number) => string;
  pct: (v: number) => string;
  /** A plain number in the reader's locale, e.g. for prefilled inputs. */
  num: (v: number, maxDecimals?: number) => string;
  /** A typed amount with digit grouping ("132000" → "132,000"), for fields not being edited. */
  groupedInput: (raw: string) => string;
}

/** EUR formatting in the app language; the currency never changes. */
export function useEurFormat(): EurFormatter {
  const { i18n } = useTranslation();
  const locale = toIntlLocale(i18n?.language);
  return useMemo(() => ({
    locale,
    eur: (v) => formatEur(v, locale),
    eur2: (v) => formatEur(v, locale, { decimals: 2 }),
    pct: (v) => formatPercent(v, locale),
    num: (v, maxDecimals = 2) => new Intl.NumberFormat(locale, { maximumFractionDigits: maxDecimals, useGrouping: false }).format(v),
    groupedInput: (raw) => {
      const n = parseLocaleNumber(raw, 'amount');
      return n === null ? raw : new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(n);
    },
  }), [locale]);
}
