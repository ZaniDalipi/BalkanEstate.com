import type { WordTable } from './matchWord';

/**
 * Sale or rent, in every language. Also read from titles and descriptions,
 * so only words that mean the deal are listed (not the French "location",
 * which an English description uses for the place).
 */
export const LISTING_TYPE_WORDS: WordTable<'sale' | 'rent'> = [
  ['sale', [
    'sale$', 'for sale', 'sell', 'prodaj', 'prodaje', 'kupoprodaj', 'prodava', 'shitj', 'shitet', 'vanzar', 'vand$', 'πωλ', 'πουλ',
    'elado', 'eladas', 'kauf', 'verkauf', 'vente$', 'a vendre', 'vendita', 'vendesi', 'продаж', 'продај', 'продава',
  ]],
  ['rent', [
    'rent', 'lease', 'letting', 'to let', 'najam', 'najma$', 'najmu$', 'najmom$', 'iznajm', 'izdavanj', 'izdaje', 'izdajem', 'zakup', 'kirij', 'qira', 'qera',
    'chiri', 'inchiri', 'ενοικ', 'μισθωσ', 'kiado', 'berlet', 'berbe', 'miete', 'mieten', 'vermiet', 'louer', 'a louer', 'affitt', 'locazione',
    'кирија', 'издавањ', 'издава', 'изнајм', 'наем',
  ]],
];
