/** Price history formatting, in the reader's locale. */

/** Euros with grouping: €120,000. */
export function fmtEur(n: number, locale?: string) {
  return `€${n.toLocaleString(locale)}`;
}

/** 2 Mar 2026. */
export function fmtDate(iso: string, locale?: string) {
  return new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Mar 26 (chart axis). */
export function fmtDateShort(iso: string, locale?: string) {
  return new Date(iso).toLocaleDateString(locale, { month: 'short', year: '2-digit' });
}

/** +4.2% / -16.7%. */
export function pct(n: number) {
  return `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
}
