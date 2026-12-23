/**
 * How the neighbourhood panel grades and labels a neighbourhood: investment
 * grade, rank, price against the city average and demand level.
 */

import type { SoftIconName } from '@/src/shared/illustrations/types';

export interface InvestmentGrade {
  grade: 'A' | 'B' | 'C' | 'D';
  label: string;
  bg: string;
  text: string;
  border: string;
  descKey: string;
  descDefault: string;
}

/** A–D from rental yield, demand and (positive) growth. */
export function investmentGrade(rentalYield: number, demandScore: number, growthYoY: number): InvestmentGrade {
  const score = rentalYield * 10 + demandScore * 0.4 + Math.max(0, growthYoY) * 2;
  const k = 'exploreCities:ui.suburbDetailPanel.';
  if (score >= 110) return { grade: 'A', label: 'Excellent', bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200', descKey: `${k}strongYieldHighDemand`, descDefault: 'Strong yield + high demand' };
  if (score >= 75) return { grade: 'B', label: 'Good', bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200', descKey: `${k}solidInvestmentProfile`, descDefault: 'Solid investment profile' };
  if (score >= 45) return { grade: 'C', label: 'Fair', bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200', descKey: `${k}moderateInvestmentCase`, descDefault: 'Moderate investment case' };
  return { grade: 'D', label: 'Weak', bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200', descKey: `${k}belowAverageMetrics`, descDefault: 'Below-average metrics' };
}

export function rankLabel(rank: number): string {
  return rank === 1 ? 'Most Premium' : rank === 2 ? '2nd Premium' : rank === 3 ? '3rd Premium' : `#${rank}`;
}

export function rankMedal(rank: number): SoftIconName | null {
  return rank === 1 ? 'medal1' : rank === 2 ? 'medal2' : rank === 3 ? 'medal3' : null;
}

/** The accent bar colour: premium, mid or value neighbourhood. */
export function rankAccent(rank: number): string {
  return rank <= 2 ? '#f59e0b' : rank <= 5 ? '#3b82f6' : '#10b981';
}

/** Price against the city average: label, text colour and the price card's tint. */
export function versusAverage(vsAvg: number) {
  return {
    label: vsAvg > 0 ? `+${vsAvg}% vs avg` : vsAvg < 0 ? `${vsAvg}% vs avg` : 'City average',
    color: vsAvg > 0 ? 'text-red-500' : vsAvg < 0 ? 'text-green-600' : 'text-neutral-500',
    cardTint: vsAvg > 5 ? 'bg-red-50 border-red-100' : vsAvg < -5 ? 'bg-green-50 border-green-100' : 'bg-neutral-50 border-neutral-100',
  };
}

export function demandLevel(score: number): { icon: SoftIconName; key: string; fallback: string } {
  const k = 'exploreCities:ui.suburbDetailPanel.';
  if (score >= 70) return { icon: 'flame', key: `${k}high`, fallback: 'High' };
  if (score >= 40) return { icon: 'chart', key: `${k}medium`, fallback: 'Medium' };
  return { icon: 'trendDown', key: `${k}low`, fallback: 'Low' };
}
