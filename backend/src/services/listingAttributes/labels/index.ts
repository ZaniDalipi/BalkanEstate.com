import type { AttributeField } from '../labelMap';
import { BG_LABELS } from './bg';
import { DE_LABELS } from './de';
import { EL_LABELS } from './el';
import { EN_LABELS } from './en';
import { FR_LABELS } from './fr';
import { HBS_LABELS } from './hbs';
import { HU_LABELS } from './hu';
import { IT_LABELS } from './it';
import { MK_LABELS } from './mk';
import { RO_LABELS } from './ro';
import { SL_LABELS } from './sl';
import { SQ_LABELS } from './sq';
import { SR_CYRILLIC_LABELS } from './srCyrillic';
import type { LanguageLabels } from './types';

/**
 * Every language's labels, by language. The app's own languages first
 * (en, sq, hr/bs/me/sr Latin, sr/me Cyrillic, mk, bg, el, ro), then the
 * languages coast agency sites often add (de, it, fr, hu, sl).
 */
export const LANGUAGE_LABELS: Readonly<Record<string, LanguageLabels>> = {
  en: EN_LABELS,
  sq: SQ_LABELS,
  hbs: HBS_LABELS,
  srCyrillic: SR_CYRILLIC_LABELS,
  mk: MK_LABELS,
  bg: BG_LABELS,
  el: EL_LABELS,
  ro: RO_LABELS,
  de: DE_LABELS,
  it: IT_LABELS,
  fr: FR_LABELS,
  hu: HU_LABELS,
  sl: SL_LABELS,
};

export interface LabelConflict {
  key: string;
  fields: AttributeField[];
  languages: string[];
}

/**
 * Folded label → field, built from every language. `norm` is how a label
 * is folded for lookup (normLabel), passed in so labels and the text they
 * are compared with are folded the same way.
 */
export const buildLabelMap = (norm: (label: string) => string): { map: Record<string, AttributeField>; conflicts: LabelConflict[] } => {
  const map: Record<string, AttributeField> = {};
  const seen = new Map<string, { fields: Set<AttributeField>; languages: Set<string> }>();
  for (const [lang, labels] of Object.entries(LANGUAGE_LABELS)) {
    for (const [field, list] of Object.entries(labels) as Array<[AttributeField, readonly string[]]>) {
      for (const label of list) {
        const key = norm(label);
        if (!key) continue;
        const entry = seen.get(key) ?? { fields: new Set(), languages: new Set() };
        entry.fields.add(field);
        entry.languages.add(lang);
        seen.set(key, entry);
        map[key] ??= field;
      }
    }
  }
  const conflicts = [...seen.entries()]
    .filter(([, e]) => e.fields.size > 1)
    .map(([key, e]) => ({ key, fields: [...e.fields], languages: [...e.languages] }));
  return { map, conflicts };
};
