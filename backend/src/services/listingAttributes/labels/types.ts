import type { AttributeField } from '../labelMap';

/**
 * The attribute labels one language uses on listing pages and in feeds,
 * written as sites write them ("Broj spavaćih soba", "Dhoma gjumi",
 * "Υπνοδωμάτια"). Accents, case, spaces and punctuation don't matter: every
 * label is folded the same way as the text it is compared with.
 */
export type LanguageLabels = Readonly<Partial<Record<AttributeField, readonly string[]>>>;
