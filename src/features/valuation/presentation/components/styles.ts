/** Shared look for Valuation V2: the financing liquid-glass recipe, blue on white. */
export {
  GLASS_INSET, GLASS_FIELD, GLASS_FIELD_OK, GLASS_FIELD_ERROR, GLASS_BUTTON,
  SEGMENT_TRACK, SEGMENT_OPTION, SEGMENT_ON, SEGMENT_OFF, FIELD_LABEL, ICON_TILE,
} from '@/src/features/financing';

export const PRIMARY_BUTTON =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.25)] transition-[background-color,transform] hover:bg-primary/90 active:scale-[0.98] motion-reduce:transform-none disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2';

export const SHIMMER = "animate-shimmer rounded-2xl bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%] motion-reduce:animate-none";

/**
 * Liquid glass for the valuation pages: a frosted, slightly tinted pane with a
 * bright top edge and a coloured halo, so the aurora behind it shows through.
 */
const GLASS_EDGE = "before:pointer-events-none before:absolute before:inset-x-6 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white before:to-transparent";
export const GLASS_SHELL =
  `relative isolate overflow-hidden rounded-[28px] border border-white/70 bg-gradient-to-br from-white/75 via-white/50 to-white/35 shadow-[0_24px_64px_-16px_rgba(30,64,175,0.22),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-1px_0_rgba(255,255,255,0.4)] ring-1 ring-white/40 backdrop-blur-2xl backdrop-saturate-150 ${GLASS_EDGE}`;
export const GLASS_CARD =
  `relative isolate rounded-3xl border border-white/70 bg-gradient-to-br from-white/80 via-white/60 to-white/45 shadow-[0_12px_36px_-12px_rgba(30,64,175,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] ring-1 ring-white/40 backdrop-blur-xl backdrop-saturate-150 ${GLASS_EDGE}`;
