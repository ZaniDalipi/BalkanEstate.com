/**
 * One spelling for the numbers people write around listings, so what is typed
 * and what a title says can be compared: "98k", "98.000 €" and "98 000 euro"
 * are all `98000 eur`, "100m²" is `100 m2`, "2+1" is `2plus1`. Pure.
 */

import { foldText } from '@/src/shared/search';

const THOUSAND = 'k|к|mij[eë]|hiljad\\p{L}*|хиљад\\p{L}*|илјад\\p{L}*|хиляд\\p{L}*|χιλιάδ\\p{L}*|tisu[cć]\\p{L}*|mii';
const MILLION = 'mil|mln|mio|million|milion\\p{L}*|milijun\\p{L}*|мил|млн|милион\\p{L}*|εκατ\\p{L}*';
const AREA = 'm2|м2|mp|sqm|sq m|sq\\. ?m|кв\\.? ?м\\.?|τ\\.? ?μ\\.?|metra katror[eë]?';
const END = '(?![\\p{L}\\p{N}])';

const amount = (unit: string, factor: number) => ({
  pattern: new RegExp(`(\\d+(?:[.,]\\d{1,2})?)\\s*(?:${unit})${END}`, 'gu'),
  write: (_: string, digits: string) => String(Math.round(Number(digits.replace(',', '.')) * factor)),
});
const thousands = amount(THOUSAND, 1_000);
const millions = amount(MILLION, 1_000_000);

export const EUR = 'eur';
export const M2 = 'm2';

/** Text folded for matching, numbers included. */
export const tidyText = (raw: string): string =>
  foldText(
    raw
      .toLowerCase()
      .replace(/²/g, '2')
      .replace(/€|\b(?:euros?|evra|evro|eura)\b|(?<!\p{L})(?:евра|евро|ευρώ)(?!\p{L})/gu, ` ${EUR} `)
      // 98.000 and 1,250,000; then 98 000, unless it reads "2 100 m2".
      .replace(/(?<!\d)(\d{1,3})((?:[.,'’]\d{3})+)(?!\d)/g, (_, head: string, rest: string) => head + rest.replace(/\D/g, ''))
      .replace(/(?<!\d)(\d{2,3})((?:[ \u00a0\u202f]\d{3})+)(?!\d|\s*[mм]2)/g, (_, head: string, rest: string) => head + rest.replace(/\D/g, ''))
      .replace(thousands.pattern, thousands.write)
      .replace(millions.pattern, millions.write)
      // "1.2m" is money, "100m" is a size.
      .replace(/(\d+(?:[.,]\d{1,2})?)[mм](?![\p{L}\p{N}])/gu, (_, digits: string) => {
        const value = Number(digits.replace(',', '.'));
        return value < 20 ? String(Math.round(value * 1_000_000)) : `${digits} ${M2} `;
      })
      .replace(new RegExp(`(\\d)\\s*(?:${AREA})${END}`, 'gu'), `$1 ${M2} `)
      .replace(/(\d+)(?:st|nd|rd|th)\b/g, '$1')
      .replace(/(\d)\s*\+\s*(\d)/g, '$1plus$2'),
  );
