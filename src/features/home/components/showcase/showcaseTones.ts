/**
 * The soft colour of each showcase feature, the way the site tints its cards
 * (a pale fill and matching ring behind the icon, a deeper shade for the link).
 * Class names written out in full so the build keeps them.
 */
export type ShowcaseTone = 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'indigo' | 'sky' | 'teal';

export const TONE_CLASSES: Record<ShowcaseTone, { tile: string; link: string; hover: string }> = {
  blue: { tile: 'bg-blue-50 ring-blue-100', link: 'text-blue-600', hover: 'hover:border-blue-200' },
  emerald: { tile: 'bg-emerald-50 ring-emerald-100', link: 'text-emerald-600', hover: 'hover:border-emerald-200' },
  violet: { tile: 'bg-violet-50 ring-violet-100', link: 'text-violet-600', hover: 'hover:border-violet-200' },
  amber: { tile: 'bg-amber-50 ring-amber-100', link: 'text-amber-600', hover: 'hover:border-amber-200' },
  rose: { tile: 'bg-rose-50 ring-rose-100', link: 'text-rose-600', hover: 'hover:border-rose-200' },
  indigo: { tile: 'bg-indigo-50 ring-indigo-100', link: 'text-indigo-600', hover: 'hover:border-indigo-200' },
  sky: { tile: 'bg-sky-50 ring-sky-100', link: 'text-sky-600', hover: 'hover:border-sky-200' },
  teal: { tile: 'bg-teal-50 ring-teal-100', link: 'text-teal-600', hover: 'hover:border-teal-200' },
};
