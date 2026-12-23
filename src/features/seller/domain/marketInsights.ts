import type { CityMarketData } from '@/src/shared/types';
import type { SoftIconName } from '@/src/shared/illustrations/types';

export type InsightKind = 'market' | 'tip';

export interface InsightCard {
  kind: InsightKind;
  /** Translation key and English fallback of the card's title. */
  titleKey: string;
  titleDefault: string;
  contentKey: string;
  contentDefault: string;
  icon: SoftIconName;
  /** The figure the card shows; only market cards have one, and only from real data. */
  highlight?: string;
  trend?: 'up' | 'down' | 'neutral';
}

const K = 'seller:ui.marketInsightsAnimation.';

/** Number-free advice: true for any listing, so it never needs data behind it. */
export const LISTING_TIPS: readonly InsightCard[] = [
  { kind: 'tip', titleKey: `${K}proTip`, titleDefault: 'Pro Tip', contentKey: `${K}tipPhotos`, contentDefault: 'Bright, clear photos of every room help buyers picture the home.', icon: 'camera' },
  { kind: 'tip', titleKey: `${K}bestPractice`, titleDefault: 'Best Practice', contentKey: `${K}tipTour`, contentDefault: "A virtual tour or floor plan answers buyers' questions before they call.", icon: 'home' },
  { kind: 'tip', titleKey: `${K}pricingStrategy`, titleDefault: 'Pricing Strategy', contentKey: `${K}tipPricing`, contentDefault: 'Pricing close to similar homes nearby tends to bring inquiries sooner.', icon: 'lightbulb' },
];

const isFigure = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** The listing's own city from the featured list, or null; never a stand-in city. */
export function findCityMarket(cities: readonly CityMarketData[], city: string | undefined): CityMarketData | null {
  const wanted = city?.trim().toLowerCase();
  if (!wanted) return null;
  return cities.find((c) => c.city.toLowerCase() === wanted) ?? null;
}

/**
 * Cards for the "while the AI works" carousel: a card for each figure the
 * city's market data actually has, then the general tips. No invented numbers.
 */
export function buildMarketInsights(data: CityMarketData | null): InsightCard[] {
  const cards: InsightCard[] = [];
  if (data && isFigure(data.avgPricePerSqm) && data.avgPricePerSqm > 0) {
    cards.push({ kind: 'market', titleKey: `${K}avgPriceM`, titleDefault: 'Avg. Price/m²', contentKey: `${K}averagePriceIn`, contentDefault: 'Average price per m² in {{city}}', icon: 'chart', highlight: `€${Math.round(data.avgPricePerSqm).toLocaleString('en-US')}`, trend: 'neutral' });
  }
  if (data && isFigure(data.averageDaysOnMarket) && data.averageDaysOnMarket > 0) {
    cards.push({ kind: 'market', titleKey: `${K}timeOnMarket`, titleDefault: 'Time on Market', contentKey: `${K}averageDaysToSell`, contentDefault: 'Average days a listing stays on the market in {{city}}', icon: 'clock', highlight: String(Math.round(data.averageDaysOnMarket)), trend: 'neutral' });
  }
  if (data && isFigure(data.priceGrowthYoY)) {
    const g = data.priceGrowthYoY;
    cards.push({ kind: 'market', titleKey: `${K}yearOverYear`, titleDefault: 'Year Over Year', contentKey: `${K}priceChangeYear`, contentDefault: 'How prices in {{city}} changed over the last year', icon: 'moneybag', highlight: `${g > 0 ? '+' : ''}${g}%`, trend: g > 0 ? 'up' : g < 0 ? 'down' : 'neutral' });
  }
  return [...cards, ...LISTING_TIPS];
}
