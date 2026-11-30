/**
 * The residence page's buttons in the app's liquid glass (`thumb-glass*` in
 * src/index.css). One place, so every button on the page is the same glass:
 *   primary   – the blue tinted glass of the main action
 *   secondary – light glass with dark text, on a white page or a light panel
 *   onPhoto   – clear glass with white text, over a photo
 *   onDark    – bright frosted glass with dark text, on a dark band
 * Each is positioned (`relative`), which the glass's rim and light need, and
 * keeps a 44px touch target. Add size or layout classes (padding, flex-1) on
 * top; never another background or border, the glass draws those.
 */
const BASE =
  'relative inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition-transform duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 motion-reduce:transition-none';

export const GLASS_BUTTON = {
  primary: `${BASE} thumb-glass-tint focus-visible:ring-primary`,
  secondary: `${BASE} thumb-glass text-slate-900 hover:text-primary focus-visible:ring-primary`,
  onPhoto: `${BASE} thumb-glass thumb-glass--clear text-white focus-visible:ring-white focus-visible:ring-offset-transparent`,
  onDark: `${BASE} thumb-glass thumb-glass--bright text-slate-950 focus-visible:ring-white focus-visible:ring-offset-slate-950`,
} as const;

/** A glass card in a list on a white page: rim and light, no blur (see .thumb-glass--flat). */
export const GLASS_CARD = 'thumb-glass thumb-glass--panel thumb-glass--flat relative';
