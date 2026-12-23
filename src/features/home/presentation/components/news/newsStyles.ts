// Country flags are data (the country itself), not icons; "All" gets a SoftIcon.
export const COUNTRY_FLAGS: Record<string, string> = {
  'Albania': '🇦🇱',
  'Serbia': '🇷🇸',
  'Croatia': '🇭🇷',
  'Greece': '🇬🇷',
  'Montenegro': '🇲🇪',
  'North Macedonia': '🇲🇰',
  'Bulgaria': '🇧🇬',
  'Kosovo': '🇽🇰',
  'Slovenia': '🇸🇮',
  'Bosnia & Herzegovina': '🇧🇦',
  'Romania': '🇷🇴',
};

export const CATEGORY_COLORS: Record<string, string> = {
  market: 'bg-slate-100 text-slate-700',
  investment: 'bg-emerald-100 text-emerald-700',
  regulation: 'bg-amber-100 text-amber-700',
  development: 'bg-violet-100 text-violet-700',
  tourism: 'bg-rose-100 text-rose-700',
};

export const ARTICLE_CATEGORY_COLORS: Record<string, { pill: string; gradient: string }> = {
  market:      { pill: 'bg-slate-100 text-slate-700',    gradient: 'bg-slate-500' },
  investment:  { pill: 'bg-emerald-100 text-emerald-700', gradient: 'bg-emerald-500' },
  regulation:  { pill: 'bg-amber-100 text-amber-700',    gradient: 'bg-amber-500' },
  development: { pill: 'bg-violet-100 text-violet-700',  gradient: 'bg-primary' },
  tourism:     { pill: 'bg-rose-100 text-rose-700',      gradient: 'bg-rose-500' },
  guide:       { pill: 'bg-blue-100 text-blue-700',      gradient: 'bg-primary' },
  lifestyle:   { pill: 'bg-pink-100 text-pink-700',      gradient: 'bg-primary' },
};
