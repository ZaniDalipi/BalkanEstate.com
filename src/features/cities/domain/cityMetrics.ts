/**
 * The figures a city page derives from its market data: safe numbers, the
 * market health score, the demand / investment / health bands, and the
 * estimator, budget and rental-income tables. Pure: labels are returned as
 * translation keys with an English default.
 */

import type { CityMarketData } from '@/src/shared/types';

export interface Band {
  labelKey: string;
  labelDefault: string;
  color: string;
  barColor: string;
}

/** A finite number, or `fallback` (default 0) for NaN, Infinity, undefined or null. */
export function safeNum(val: unknown, fallback = 0): number {
  if (val == null) return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

/** A long date ("September 1, 2026"), or '—' for a missing or invalid one. */
export function safeFormatDate(dateStr: string | undefined | null, locale = 'en-US'): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' });
}

export interface CityFigures {
  /** At least 1, so it can divide. */
  avgPrice: number;
  medianPrice: number;
  yoyGrowth: number;
  momGrowth: number;
  rentalYield: number;
  demandScore: number;
  investmentScore: number;
  listingsCount: number;
  soldLastMonth: number;
  daysOnMarket: number;
  /** Composite 0–100 from demand, investment, rental yield and growth. */
  healthScore: number;
}

export function cityFigures(city: CityMarketData): CityFigures {
  const avgPrice = safeNum(city.avgPricePerSqm, 1);
  const yoyGrowth = safeNum(city.priceGrowthYoY);
  const rentalYield = safeNum(city.rentalYield);
  const demandScore = clamp(safeNum(city.demandScore), 0, 100);
  const investmentScore = clamp(safeNum(city.investmentScore), 0, 100);
  const healthScore = clamp(
    Math.round(
      demandScore * 0.3 +
      investmentScore * 0.3 +
      clamp(rentalYield * 10, 0, 100) * 0.2 +
      clamp(50 + yoyGrowth * 5, 0, 100) * 0.2,
    ),
    0,
    100,
  );
  return {
    avgPrice,
    medianPrice: safeNum(city.medianPrice),
    yoyGrowth,
    momGrowth: safeNum(city.priceGrowthMoM),
    rentalYield,
    demandScore,
    investmentScore,
    listingsCount: safeNum(city.listingsCount),
    soldLastMonth: safeNum(city.soldLastMonth),
    daysOnMarket: safeNum(city.averageDaysOnMarket),
    healthScore,
  };
}

export function demandBand(score: number): Band {
  if (score >= 70) return { labelKey: 'cityCard.demandHigh', labelDefault: 'High', color: 'text-green-600', barColor: 'bg-green-500' };
  if (score >= 40) return { labelKey: 'cityCard.demandMedium', labelDefault: 'Moderate', color: 'text-amber-600', barColor: 'bg-amber-500' };
  return { labelKey: 'cityCard.demandLow', labelDefault: 'Low', color: 'text-red-500', barColor: 'bg-red-500' };
}

export function investmentBand(score: number): Band {
  if (score >= 70) return { labelKey: 'cityCard.investmentExcellent', labelDefault: 'Excellent', color: 'text-green-600', barColor: 'bg-green-500' };
  if (score >= 40) return { labelKey: 'cityCard.investmentGood', labelDefault: 'Good', color: 'text-blue-600', barColor: 'bg-primary' };
  return { labelKey: 'cityCard.investmentFair', labelDefault: 'Fair', color: 'text-neutral-500', barColor: 'bg-neutral-500' };
}

export interface HealthBand {
  labelKey: string;
  labelDefault: string;
  color: string;
  ring: string;
}

export function healthBand(score: number): HealthBand {
  if (score >= 75) return { labelKey: 'dashboard.healthExcellent', labelDefault: 'Excellent', color: 'text-green-600', ring: 'stroke-green-500' };
  if (score >= 50) return { labelKey: 'dashboard.healthGood', labelDefault: 'Good', color: 'text-blue-600', ring: 'stroke-blue-500' };
  if (score >= 25) return { labelKey: 'dashboard.healthFair', labelDefault: 'Fair', color: 'text-amber-600', ring: 'stroke-amber-500' };
  return { labelKey: 'dashboard.healthPoor', labelDefault: 'Poor', color: 'text-red-600', ring: 'stroke-red-500' };
}

export type MarketTrend = CityMarketData['marketTrend'];

/** Colour classes, icon and label key of a market trend. */
export function trendTone(trend: MarketTrend | string) {
  if (trend === 'rising') return { classes: 'text-green-600 bg-green-50', icon: 'trendUp' as const, labelKey: 'trends.rising' };
  if (trend === 'declining') return { classes: 'text-red-600 bg-red-50', icon: 'trendDown' as const, labelKey: 'trends.declining' };
  return { classes: 'text-neutral-600 bg-neutral-50', icon: 'chart' as const, labelKey: 'trends.stable' };
}

/** Icon for a signed change: up, down or flat. */
export function changeIcon(value: number): 'trendUp' | 'trendDown' | 'chart' {
  return value > 0 ? 'trendUp' : value < 0 ? 'trendDown' : 'chart';
}

/** Text colour for a signed change. */
export function changeColor(value: number): string {
  return value > 0 ? 'text-green-600' : value < 0 ? 'text-red-600' : 'text-neutral-700';
}

/** '+3' for a rise, '-2' / '0' otherwise. */
export function signed(value: number): string {
  return `${value > 0 ? '+' : ''}${value}`;
}

export const APARTMENT_SIZES = [
  { size: 40, labelKey: 'dashboard.studio', labelDefault: 'Studio', desc: '~40 m²' },
  { size: 60, labelKey: 'dashboard.oneBed', labelDefault: '1-Bedroom', desc: '~60 m²' },
  { size: 85, labelKey: 'dashboard.twoBed', labelDefault: '2-Bedroom', desc: '~85 m²' },
  { size: 120, labelKey: 'dashboard.threeBed', labelDefault: '3-Bedroom', desc: '~120 m²' },
] as const;

export const BUDGET_TIERS = [
  { budget: 50000, color: 'bg-emerald-500', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  { budget: 100000, color: 'bg-primary', bg: 'bg-blue-50', text: 'text-blue-700' },
  { budget: 150000, color: 'bg-primary', bg: 'bg-violet-50', text: 'text-violet-700' },
  { budget: 250000, color: 'bg-amber-500', bg: 'bg-amber-50', text: 'text-amber-700' },
] as const;

const LARGEST_BUDGET = 250000;

/** What a budget buys at a price per m²: the area and its bar width against the largest budget. */
export function budgetArea(budget: number, pricePerSqm: number) {
  const sqm = Math.round(budget / pricePerSqm);
  const maxSqm = Math.round(LARGEST_BUDGET / pricePerSqm);
  return { sqm, barWidth: Math.min(100, (sqm / maxSqm) * 100) };
}

/** The kind of home an area is, as a translation key and English default. */
export function budgetHomeKind(sqm: number): { key: string; fallback: string } {
  if (sqm < 35) return { key: 'dashboard.budgetStudio', fallback: 'Compact studio or small flat' };
  if (sqm < 55) return { key: 'dashboard.budgetOneBed', fallback: 'Comfortable 1-bedroom apartment' };
  if (sqm < 80) return { key: 'dashboard.budgetTwoBed', fallback: 'Spacious 2-bedroom apartment' };
  if (sqm < 110) return { key: 'dashboard.budgetThreeBed', fallback: 'Large 3-bedroom family apartment' };
  return { key: 'dashboard.budgetHouse', fallback: 'Premium property or small house' };
}

export const RENTAL_INVESTMENTS = [
  { value: 50000, label: '€50K' },
  { value: 100000, label: '€100K' },
  { value: 200000, label: '€200K' },
] as const;

export function rentalIncome(investment: number, yieldPercent: number) {
  const annual = Math.round(investment * (yieldPercent / 100));
  return { annual, monthly: Math.round(annual / 12) };
}

/** The country's cities by price, each with its bar width against the dearest. */
export function countryPriceBars(cities: CityMarketData[]) {
  const maxPrice = Math.max(...cities.map((c) => c.avgPricePerSqm));
  return [...cities]
    .sort((a, b) => b.avgPricePerSqm - a.avgPricePerSqm)
    .map((city) => ({ city, barWidth: Math.max(8, (city.avgPricePerSqm / maxPrice) * 100) }));
}
