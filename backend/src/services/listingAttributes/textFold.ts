/**
 * Text folded for matching across languages and spellings: lower case,
 * accents and diacritics removed ("Namještaj" → "namjestaj", "Πώληση" →
 * "πωληση", "Vânzare" → "vanzare", "Çmimi" → "cmimi"), plus the letters
 * that don't decompose (đ → d, ß → ss, ł → l). Used on both sides of every
 * comparison, so a dictionary entry written with its proper spelling still
 * matches a site that leaves the accents out, and the other way round.
 */
export const foldText = (s: string): string =>
  s
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/ß/g, 'ss')
    .replace(/ł/g, 'l')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
