// Gradient presets for agency banners (same as AgencyDetailPage)
const GRADIENT_PRESETS = [
  { id: 'default', gradient: 'from-blue-600 via-blue-700 to-indigo-900',   css: 'linear-gradient(135deg, #2563eb, #1d4ed8, #312e81)' },
  { id: 'sunset',  gradient: 'from-orange-500 via-pink-500 to-purple-600',  css: 'linear-gradient(135deg, #f97316, #ec4899, #9333ea)' },
  { id: 'forest',  gradient: 'from-green-600 via-teal-600 to-cyan-700',     css: 'linear-gradient(135deg, #16a34a, #0d9488, #0e7490)' },
  { id: 'royal',   gradient: 'from-purple-600 via-purple-700 to-indigo-900',css: 'linear-gradient(135deg, #9333ea, #7e22ce, #312e81)' },
  { id: 'fire',    gradient: 'from-red-600 via-orange-600 to-yellow-500',   css: 'linear-gradient(135deg, #dc2626, #ea580c, #eab308)' },
  { id: 'night',   gradient: 'from-gray-900 via-blue-900 to-purple-900',    css: 'linear-gradient(135deg, #111827, #1e3a5f, #581c87)' },
  { id: 'mint',    gradient: 'from-emerald-400 via-teal-500 to-cyan-600',   css: 'linear-gradient(135deg, #34d399, #14b8a6, #0891b2)' },
  { id: 'rose',    gradient: 'from-pink-400 via-rose-400 to-red-500',       css: 'linear-gradient(135deg, #f472b6, #fb7185, #ef4444)' },
];

/** The stored gradient (a preset's id or classes) as CSS; null when there is none. */
export const resolveGradientCss = (stored?: string): string | null => {
  if (!stored) return null;
  const preset = GRADIENT_PRESETS.find(p => p.gradient === stored || p.id === stored);
  return preset?.css ?? null;
};
