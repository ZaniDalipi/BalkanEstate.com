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

/**
 * A text field the iOS way: filled, rounded, no hard border; it lightens and
 * takes a soft blue ring on focus, and a red one when it was refused.
 */
export const GLASS_FIELD =
  'block w-full rounded-2xl border-0 bg-slate-900/[0.045] px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 ring-1 ring-inset ring-slate-900/[0.06] transition-[background-color,box-shadow] duration-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/45 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-500/70 disabled:opacity-60 motion-reduce:transition-none';
