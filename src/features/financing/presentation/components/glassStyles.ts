/**
 * Liquid-glass recipe for the financing calculator, kept in one place so
 * every surface, field and control looks the same. Plain Tailwind
 * utilities (not the global .glass-* classes, which sit outside the
 * utility layer and cannot be adjusted per state, e.g. for an error ring).
 */

/** Outer shell: frosted white over a soft colour wash (see GlassWash). */
export const GLASS_SHELL =
  'relative isolate overflow-hidden rounded-[28px] border border-white/80 bg-white/55 shadow-[0_10px_40px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-2xl';

/** A raised card inside the shell. */
export const GLASS_CARD =
  'rounded-3xl border border-white/80 bg-white/65 shadow-[0_4px_18px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl';

/** A quieter, sunken surface: notes, groups, panel bodies. */
export const GLASS_INSET = 'rounded-2xl bg-white/45 ring-1 ring-inset ring-slate-900/[0.05]';

/** Tile that holds a SoftIcon. */
export const ICON_TILE =
  'flex flex-shrink-0 items-center justify-center rounded-2xl border border-white/90 bg-gradient-to-b from-white to-white/60 shadow-[0_2px_8px_rgba(15,23,42,0.07),inset_0_1px_0_rgba(255,255,255,1)]';

/** Text and number inputs, selects. */
export const GLASS_FIELD =
  'w-full min-h-[48px] rounded-2xl border-0 bg-white/75 px-4 text-base text-neutral-900 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-inset backdrop-blur transition-[box-shadow,background-color] focus:bg-white focus:outline-none focus:ring-2';
export const GLASS_FIELD_OK = 'ring-slate-900/10 focus:ring-primary/50';
export const GLASS_FIELD_ERROR = 'ring-red-400 focus:ring-red-400';

/** Segmented track and its options (chips, % / € switch, tabs). */
export const SEGMENT_TRACK = 'rounded-2xl bg-slate-900/[0.05] p-1 ring-1 ring-inset ring-slate-900/[0.04]';
export const SEGMENT_OPTION =
  'min-h-[44px] min-w-[44px] rounded-xl px-2 text-sm font-semibold tabular-nums transition-[background-color,color,box-shadow] duration-200 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50';
export const SEGMENT_ON = 'bg-white text-primary shadow-[0_2px_10px_rgba(15,23,42,0.10),inset_0_1px_0_rgba(255,255,255,1)] ring-1 ring-slate-900/[0.04]';
export const SEGMENT_OFF = 'text-neutral-700 hover:bg-white/60 hover:text-neutral-900';

/** Secondary action button. */
export const GLASS_BUTTON =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/90 bg-white/70 px-4 text-sm font-semibold text-neutral-800 shadow-[0_2px_10px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur transition-[background-color,box-shadow,transform] hover:bg-white hover:shadow-[0_6px_18px_rgba(15,23,42,0.10)] active:scale-[0.98] motion-reduce:transform-none disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50';

/** Field label row: icon + text. */
export const FIELD_LABEL = 'flex items-center gap-2 text-[15px] font-semibold text-neutral-900';
