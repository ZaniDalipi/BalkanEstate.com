/**
 * EUR is the only currency of the financing calculator, whatever the country
 * or language. The locale only changes separators and symbol position.
 */
export interface EurFormatOptions {
  /** 0 for overview figures, 2 for instalments and detailed rows. */
  decimals?: 0 | 2;
}

export function formatEur(amount: number, intlLocale: string, options: EurFormatOptions = {}): string {
  const decimals = options.decimals ?? 0;
  const factor = decimals === 2 ? 100 : 1;
  const rounded = Number.isFinite(amount) ? Math.round(amount * factor) / factor : 0;
  const safe = rounded === 0 ? 0 : rounded; // never "−0 €"
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

/** A percentage such as "3,2 %" in the reader's locale. */
export function formatPercent(valuePct: number, intlLocale: string, maxDecimals = 2): string {
  const safe = Number.isFinite(valuePct) && valuePct !== 0 ? valuePct : 0;
  return new Intl.NumberFormat(intlLocale, {
    style: 'percent',
    maximumFractionDigits: maxDecimals,
  }).format(safe / 100);
}
