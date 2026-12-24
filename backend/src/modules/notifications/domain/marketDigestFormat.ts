import { escapeHtml } from './emailHtml';
import type { CityMarketDigestCity, MarketTrendLabel } from './emailData';

/** Hard cap so a runaway caller cannot render a 200-city email. */
export const MAX_DIGEST_CITIES = 12;

export const CHANGE_PALETTE: Record<'up' | 'down' | 'flat', {
  strong: string;
  wash: string;
  border: string;
  arrow: string;
}> = {
  up: { strong: '#15803d', wash: '#f0fdf4', border: '#bbf7d0', arrow: '▲' },
  down: { strong: '#b91c1c', wash: '#fef2f2', border: '#fecaca', arrow: '▼' },
  flat: { strong: '#4b5563', wash: '#f9fafb', border: '#e5e7eb', arrow: '■' },
};

export const TREND_PALETTE: Record<MarketTrendLabel, {
  label: string;
  icon: string;
  strong: string;
  wash: string;
}> = {
  rising: { label: 'Rising market', icon: '📈', strong: '#15803d', wash: '#dcfce7' },
  stable: { label: 'Stable market', icon: '➖', strong: '#1d4ed8', wash: '#dbeafe' },
  declining: { label: 'Declining market', icon: '📉', strong: '#b91c1c', wash: '#fee2e2' },
};

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function directionOf(changePct: number): 'up' | 'down' | 'flat' {
  if (changePct > 0) return 'up';
  if (changePct < 0) return 'down';
  return 'flat';
}

export function formatSignedPct(changePct: number): string {
  const rounded = Math.abs(Math.round(changePct * 10) / 10);
  const sign = changePct > 0 ? '+' : changePct < 0 ? '−' : '';
  return `${sign}${rounded.toFixed(1)}%`;
}

export function formatEurPerSqmPlain(value: number): string {
  return `€${Math.round(value).toLocaleString('en-US')}`;
}

export function formatEurPerSqm(value: number): string {
  return escapeHtml(formatEurPerSqmPlain(value));
}

/**
 * A city is renderable only when every number the layout depends on is real.
 * Dropping a malformed city is always preferable to emailing "NaN%".
 */
export function isRenderableDigestCity(city: CityMarketDigestCity): boolean {
  return Boolean(city)
    && typeof city.city === 'string' && city.city.trim().length > 0
    && typeof city.country === 'string' && city.country.trim().length > 0
    && isFiniteNumber(city.changePct)
    && isFiniteNumber(city.previousPricePerSqm) && city.previousPricePerSqm > 0
    && isFiniteNumber(city.currentPricePerSqm) && city.currentPricePerSqm > 0
    && city.marketTrend in TREND_PALETTE
    && city.previousMarketTrend in TREND_PALETTE;
}
