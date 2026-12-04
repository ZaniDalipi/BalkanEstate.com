/**
 * Cover gradients an agency can pick instead of a cover image.
 *
 * The stored value is the preset's Tailwind class string (older records may
 * hold the preset id); `css` is what is rendered, so the gradient survives the
 * Tailwind build's purge. One list for the agency page, the agencies list and
 * the featured agencies (they each had a copy).
 */
export interface GradientPreset {
  id: string;
  name: string;
  gradient: string;
  css: string;
}

export const GRADIENT_PRESETS: readonly GradientPreset[] = [
  { id: 'default', name: 'Ocean Blue',   gradient: 'from-blue-600 via-blue-700 to-indigo-900',    css: 'linear-gradient(135deg, #2563eb, #1d4ed8, #312e81)' },
  { id: 'sunset',  name: 'Sunset',       gradient: 'from-orange-500 via-pink-500 to-purple-600',  css: 'linear-gradient(135deg, #f97316, #ec4899, #9333ea)' },
  { id: 'forest',  name: 'Forest',       gradient: 'from-green-600 via-teal-600 to-cyan-700',     css: 'linear-gradient(135deg, #16a34a, #0d9488, #0e7490)' },
  { id: 'royal',   name: 'Royal Purple', gradient: 'from-purple-600 via-purple-700 to-indigo-900', css: 'linear-gradient(135deg, #9333ea, #7e22ce, #312e81)' },
  { id: 'fire',    name: 'Fire',         gradient: 'from-red-600 via-orange-600 to-yellow-500',   css: 'linear-gradient(135deg, #dc2626, #ea580c, #eab308)' },
  { id: 'night',   name: 'Night Sky',    gradient: 'from-gray-900 via-blue-900 to-purple-900',    css: 'linear-gradient(135deg, #111827, #1e3a5f, #581c87)' },
  { id: 'mint',    name: 'Mint Fresh',   gradient: 'from-emerald-400 via-teal-500 to-cyan-600',   css: 'linear-gradient(135deg, #34d399, #14b8a6, #0891b2)' },
  { id: 'rose',    name: 'Rose Gold',    gradient: 'from-pink-400 via-rose-400 to-red-500',       css: 'linear-gradient(135deg, #f472b6, #fb7185, #ef4444)' },
];

/** The agency page's banner when no gradient is stored or it is not a preset. */
export const DEFAULT_GRADIENT_CSS = 'linear-gradient(135deg, #1e293b, #0f172a, #1e1b4b)';

/** Whether a stored value names this preset (by class string or by id). */
export const isPresetSelected = (stored: string | undefined, preset: GradientPreset): boolean =>
  !!stored && (preset.gradient === stored || preset.id === stored);

/** The preset's CSS gradient, or null when nothing (known) is stored: cards pick their own fallback. */
export const presetGradientCss = (stored?: string): string | null => {
  if (!stored) return null;
  return GRADIENT_PRESETS.find(p => isPresetSelected(stored, p))?.css ?? null;
};

/** The CSS gradient for the agency page's banner. */
export const resolveGradientCss = (stored?: string): string => presetGradientCss(stored) ?? DEFAULT_GRADIENT_CSS;
