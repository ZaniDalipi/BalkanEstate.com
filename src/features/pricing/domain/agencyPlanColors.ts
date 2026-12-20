import type { PromotionPlan } from './pricingTypes';

// Color presets mapped from cardStyle.gradientFrom
export interface AgencyColorPreset {
  gradient: string;
  border: string;
  borderHighlighted: string;
  price: string;
  checkBg: string;
  checkText: string;
  button: string;
  badge: string;
  selectedBorder: string;
  selectedBg: string;
  selectedRing: string;
  selectedText: string;
  selectedPrice: string;
}

const COLOR_PRESETS: Record<string, AgencyColorPreset> = {
  amber: {
    gradient: 'bg-amber-50',
    border: 'border-amber-200',
    borderHighlighted: 'border-amber-300',
    price: 'text-amber-600',
    checkBg: 'bg-amber-200',
    checkText: 'text-amber-700',
    button: 'bg-primary hover:bg-primary-dark',
    badge: 'bg-amber-500',
    selectedBorder: 'border-amber-500',
    selectedBg: 'bg-amber-50',
    selectedRing: 'ring-amber-200',
    selectedText: 'text-amber-700',
    selectedPrice: 'text-amber-600',
  },
  purple: {
    gradient: 'bg-blue-50',
    border: 'border-purple-200',
    borderHighlighted: 'border-purple-300',
    price: 'text-purple-600',
    checkBg: 'bg-purple-200',
    checkText: 'text-purple-700',
    button: 'bg-primary hover:bg-primary-dark',
    badge: 'bg-primary',
    selectedBorder: 'border-purple-500',
    selectedBg: 'bg-purple-50',
    selectedRing: 'ring-purple-200',
    selectedText: 'text-purple-700',
    selectedPrice: 'text-purple-600',
  },
  cyan: {
    gradient: 'bg-blue-50',
    border: 'border-cyan-200',
    borderHighlighted: 'border-cyan-300',
    price: 'text-cyan-600',
    checkBg: 'bg-cyan-200',
    checkText: 'text-cyan-700',
    button: 'bg-primary hover:bg-primary-dark',
    badge: 'bg-primary',
    selectedBorder: 'border-cyan-500',
    selectedBg: 'bg-cyan-50',
    selectedRing: 'ring-cyan-200',
    selectedText: 'text-cyan-700',
    selectedPrice: 'text-cyan-600',
  },
  green: {
    gradient: 'bg-green-50',
    border: 'border-green-200',
    borderHighlighted: 'border-green-300',
    price: 'text-green-600',
    checkBg: 'bg-green-200',
    checkText: 'text-green-700',
    button: 'bg-primary hover:bg-primary-dark',
    badge: 'bg-green-500',
    selectedBorder: 'border-green-500',
    selectedBg: 'bg-green-50',
    selectedRing: 'ring-green-200',
    selectedText: 'text-green-700',
    selectedPrice: 'text-green-600',
  },
};

export function agencyColorPreset(cardStyle?: PromotionPlan['cardStyle']): AgencyColorPreset {
  const from = cardStyle?.gradientFrom || '';
  if (from.includes('purple')) return COLOR_PRESETS.purple;
  if (from.includes('cyan') || from.includes('blue')) return COLOR_PRESETS.cyan;
  if (from.includes('green') || from.includes('emerald')) return COLOR_PRESETS.green;
  return COLOR_PRESETS.amber; // default for amber/orange
}
