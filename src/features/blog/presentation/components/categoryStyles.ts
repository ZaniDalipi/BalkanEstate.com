/** Tailwind classes per article category: the label pill and the card's accent gradient. */
export interface CategoryStyle { pill: string; accent: string }

const CATEGORY_STYLES: Readonly<Record<string, CategoryStyle>> = {
  market:      { pill: 'bg-slate-100 text-slate-700',    accent: 'from-slate-400 to-slate-600' },
  investment:  { pill: 'bg-emerald-100 text-emerald-700', accent: 'from-emerald-400 to-teal-500' },
  regulation:  { pill: 'bg-amber-100 text-amber-700',    accent: 'from-amber-400 to-orange-500' },
  development: { pill: 'bg-violet-100 text-violet-700',  accent: 'from-violet-400 to-purple-500' },
  tourism:     { pill: 'bg-rose-100 text-rose-700',      accent: 'from-rose-400 to-pink-500' },
  guide:       { pill: 'bg-blue-100 text-blue-700',      accent: 'from-blue-400 to-indigo-500' },
  lifestyle:   { pill: 'bg-pink-100 text-pink-700',      accent: 'from-pink-400 to-rose-500' },
};

const FALLBACK: CategoryStyle = { pill: 'bg-neutral-100 text-neutral-700', accent: 'from-slate-400 to-slate-600' };

export const categoryStyle = (category: string): CategoryStyle => CATEGORY_STYLES[category] ?? FALLBACK;
