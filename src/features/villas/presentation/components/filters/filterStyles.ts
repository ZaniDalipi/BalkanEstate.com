/* Chip classes: gilded gold accent to match the villa brand */
export const CHIP_BASE     = 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer whitespace-nowrap select-none';
export const CHIP_ACTIVE   = 'bg-[var(--color-villa-gold)]/15 text-[var(--color-villa-gold-ink)] border-[var(--color-villa-gold)] font-semibold';
export const CHIP_INACTIVE = 'bg-white text-gray-500 border-gray-200 hover:border-[var(--color-villa-gold)]/60 hover:text-[var(--color-villa-gold-ink)]';

export const STEP_ACTIVE   = 'bg-[var(--color-villa-gold-bright)]/15 text-[var(--color-primary)] border-[var(--color-villa-gold-bright)]';
export const STEP_INACTIVE = 'bg-white text-gray-500 border-gray-200 hover:border-[var(--color-villa-gold-bright)]/60 hover:text-[var(--color-primary)]';

/** The thin vertical rule between groups in the compact row. */
export const ROW_DIVIDER = 'flex-shrink-0 w-px h-5 bg-gray-200 mx-2.5';

export const FULL_LABEL  = 'block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide';
export const FULL_SELECT = 'glass-select block w-full text-sm px-3 py-2.5 rounded-xl';
export const FULL_INPUT  = 'glass-input block w-full text-sm px-3 py-2.5 rounded-xl';
