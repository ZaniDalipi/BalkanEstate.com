/** Tailwind classes per article category: the label pill and the card's accent colour. */
export interface CategoryStyle { pill: string; accent: string }

const CATEGORY_STYLES: Readonly<Record<string, CategoryStyle>> = {
  market:      { pill: 'bg-slate-100 text-slate-700',    accent: 'bg-slate-500' },
  investment:  { pill: 'bg-emerald-100 text-emerald-700', accent: 'bg-emerald-500' },
  regulation:  { pill: 'bg-amber-100 text-amber-700',    accent: 'bg-amber-500' },
  development: { pill: 'bg-violet-100 text-violet-700',  accent: 'bg-primary' },
  tourism:     { pill: 'bg-rose-100 text-rose-700',      accent: 'bg-rose-500' },
  guide:       { pill: 'bg-blue-100 text-blue-700',      accent: 'bg-primary' },
  lifestyle:   { pill: 'bg-pink-100 text-pink-700',      accent: 'bg-primary' },
};

const FALLBACK: CategoryStyle = { pill: 'bg-neutral-100 text-neutral-700', accent: 'bg-slate-500' };

export const categoryStyle = (category: string): CategoryStyle => CATEGORY_STYLES[category] ?? FALLBACK;
