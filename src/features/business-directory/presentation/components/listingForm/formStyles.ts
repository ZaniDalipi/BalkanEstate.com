import type { FieldErrorKey } from '../../../domain/listingForm';

/** A section card of the listing form. */
export const SECTION_CARD = 'bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm';
export const SECTION_TITLE = 'text-lg font-semibold text-neutral-900';
export const FIELD_LABEL = 'block text-sm font-medium text-neutral-700 mb-1';
/** A text field that never shows an error. */
export const PLAIN_INPUT = 'w-full px-4 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors';
export const ADD_BUTTON = 'px-4 py-2.5 bg-neutral-100 text-neutral-700 rounded-xl hover:bg-neutral-200 transition-colors font-medium';

const errorRing = (shown: FieldErrorKey | null, field?: FieldErrorKey) =>
  shown === field ? 'border-red-500 ring-2 ring-red-100' : 'border-neutral-300';

/** A required text field, red while it is the missing one. */
export const inputClasses = (shown: FieldErrorKey | null, field?: FieldErrorKey) =>
  `w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${errorRing(shown, field)}`;

export const selectClasses = (shown: FieldErrorKey | null, field?: FieldErrorKey) =>
  `w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors bg-white appearance-none ${errorRing(shown, field)}`;
