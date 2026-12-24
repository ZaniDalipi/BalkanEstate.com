/**
 * Garages and business premises in imported listings.
 *
 * Both used to be filed as 'other', which keeps every attribute, so an
 * imported garage could advertise a terrace and never appeared under parking.
 * They now get their own types, by the words the sources use for them.
 *
 * These words also turn up in homes' listings ("Stan sa garažom", "u
 * poslovnoj zgradi"), so the caller tries the home and land words first and
 * only falls back to these. Among these, the first one in the text decides:
 * "Poslovni prostor sa garažom" is premises, "Garaža u poslovnoj zgradi" a
 * garage.
 *
 * Pure: no I/O.
 */

export type NonResidentialType = 'parking' | 'commercial';

/**
 * Word beginnings, after accents are stripped and the text lower-cased:
 * "garaz" covers garaža, garaže, garažno and the Albanian garazh. Short or
 * ambiguous words are in `EXACT_WORDS` instead — "lokal" would otherwise match
 * "lokalitet", and "ured" is no prefix of anything but "uredi".
 */
const PREFIXES: Record<NonResidentialType, readonly string[]> = {
  parking: [
    'garaz', 'garage', 'parking', 'parkir', 'parkplatz', 'stellplatz', 'tiefgarage', 'parcare',
    'гараж', 'паркинг', 'паркомяст', 'γκαραζ', 'σταθμευσ',
  ],
  commercial: [
    'commercial', 'comercial', 'poslovn', 'kancelarij', 'magacin', 'skladist', 'warehouse', 'retail',
    'dyqan', 'gewerbe', 'negozi', 'uffic', 'restoran', 'restaurant',
    'пословн', 'деловн', 'деловен', 'канцелариј', 'магацин', 'продавниц', 'склад',
    'καταστημ', 'γραφει', 'επαγγελματικ',
  ],
};

const EXACT_WORDS: Record<NonResidentialType, readonly string[]> = {
  parking: ['box', 'boks'],
  commercial: [
    'office', 'offices', 'shop', 'shops', 'store', 'stores', 'premises', 'hotel', 'hotels',
    'lokal', 'lokali', 'lokala', 'lokale', 'lokalet', 'ured', 'uredi', 'ureda',
    'zyre', 'zyra', 'birou', 'birouri', 'buro', 'laden', 'hala', 'hale',
    'локал', 'локали', 'офис', 'офиси', 'магазин', 'магазини',
  ],
};

const TYPES: readonly NonResidentialType[] = ['parking', 'commercial'];

/** Accents off, lower case, split into words of any script. */
export const wordsOf = (text: string): string[] =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);

const typeOfWord = (word: string): NonResidentialType | undefined =>
  TYPES.find((type) => EXACT_WORDS[type].includes(word) || PREFIXES[type].some((prefix) => word.startsWith(prefix)));

/** The first garage or premises word in the text decides; undefined when there is none. */
export const nonResidentialTypeIn = (text: unknown): NonResidentialType | undefined => {
  if (typeof text !== 'string' || !text) return undefined;
  for (const word of wordsOf(text)) {
    const type = typeOfWord(word);
    if (type) return type;
  }
  return undefined;
};
