import type { PromotionPlan } from './pricingTypes';

// Color presets mapped from cardStyle.gradientFrom — matches admin presets
export interface OfferColorPreset {
  cardBg: string;
  cardBgSelected: string;
  border: string;
  borderSelected: string;
  priceText: string;
  labelBg: string;
  featureCheck: string;
  countdownText: string;
  button: string;
  badge: string;
}

const OFFER_COLOR_PRESETS: Record<string, OfferColorPreset> = {
  slate: {
    cardBg: 'bg-gradient-to-br from-slate-800 to-slate-900',
    cardBgSelected: 'bg-slate-900',
    border: 'border-slate-700',
    borderSelected: 'border-amber-400',
    priceText: 'text-amber-400',
    labelBg: 'bg-amber-500/20 text-amber-300',
    featureCheck: 'text-amber-400',
    countdownText: 'text-amber-400/70',
    button: 'bg-primary hover:bg-primary-dark',
    badge: 'bg-amber-500',
  },
  purple: {
    cardBg: 'bg-blue-50',
    cardBgSelected: 'bg-purple-100',
    border: 'border-purple-200',
    borderSelected: 'border-purple-400',
    priceText: 'text-purple-600',
    labelBg: 'bg-purple-100 text-purple-700',
    featureCheck: 'text-purple-500',
    countdownText: 'text-purple-500',
    button: 'bg-primary hover:bg-primary-dark',
    badge: 'bg-primary',
  },
  cyan: {
    cardBg: 'bg-blue-50',
    cardBgSelected: 'bg-cyan-100',
    border: 'border-cyan-300',
    borderSelected: 'border-cyan-400',
    priceText: 'text-cyan-600',
    labelBg: 'bg-cyan-100 text-cyan-700',
    featureCheck: 'text-cyan-500',
    countdownText: 'text-cyan-500',
    button: 'bg-primary hover:bg-primary-dark',
    badge: 'bg-primary',
  },
  amber: {
    cardBg: 'bg-amber-50',
    cardBgSelected: 'bg-amber-100',
    border: 'border-amber-200',
    borderSelected: 'border-amber-400',
    priceText: 'text-amber-600',
    labelBg: 'bg-amber-100 text-amber-700',
    featureCheck: 'text-amber-500',
    countdownText: 'text-amber-500',
    button: 'bg-primary hover:bg-primary-dark',
    badge: 'bg-amber-500',
  },
  gray: {
    cardBg: 'bg-gradient-to-br from-gray-100 to-gray-200',
    cardBgSelected: 'bg-gray-200',
    border: 'border-gray-300',
    borderSelected: 'border-gray-500',
    priceText: 'text-gray-900',
    labelBg: 'bg-gray-200 text-gray-700',
    featureCheck: 'text-gray-600',
    countdownText: 'text-gray-500',
    button: 'bg-primary hover:bg-primary-dark',
    badge: 'bg-gray-600',
  },
  rose: {
    cardBg: 'bg-rose-50',
    cardBgSelected: 'bg-rose-100',
    border: 'border-rose-200',
    borderSelected: 'border-rose-400',
    priceText: 'text-rose-600',
    labelBg: 'bg-rose-100 text-rose-700',
    featureCheck: 'text-rose-500',
    countdownText: 'text-rose-500',
    button: 'bg-rose-500 hover:bg-rose-600',
    badge: 'bg-rose-500',
  },
};

export function offerColorPreset(cardStyle?: PromotionPlan['cardStyle']): OfferColorPreset {
  const from = cardStyle?.gradientFrom || '';
  if (from.includes('slate')) return OFFER_COLOR_PRESETS.slate;
  if (from.includes('purple')) return OFFER_COLOR_PRESETS.purple;
  if (from.includes('cyan') || from.includes('blue')) return OFFER_COLOR_PRESETS.cyan;
  if (from.includes('gray')) return OFFER_COLOR_PRESETS.gray;
  if (from.includes('rose') || from.includes('pink')) return OFFER_COLOR_PRESETS.rose;
  if (from.includes('amber') || from.includes('orange') || from.includes('yellow')) return OFFER_COLOR_PRESETS.amber;
  return OFFER_COLOR_PRESETS.rose; // default
}

/** Whole days until an offer ends (0 once it has), or null without an end date. */
export function daysLeft(availableTo: string | undefined, now: number): number | null {
  if (!availableTo) return null;
  return Math.max(0, Math.ceil((new Date(availableTo).getTime() - now) / (1000 * 60 * 60 * 24)));
}
