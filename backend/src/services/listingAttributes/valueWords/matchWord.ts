import { foldText } from '../textFold';

/**
 * Words that mean one value, in every language: `[value, words]` in the
 * order they are tried. A word matches at the start of a word of the text
 * ("namjest" matches "Namješteno"), or as a whole word when it ends in `$`
 * ("ost$" is the German "Ost", not "ostalo"). Phrases work too ("za renovir").
 * List the narrower value first: "unfurnished" before "furnished".
 */
export type WordTable<T extends string> = ReadonlyArray<readonly [T, readonly string[]]>;

interface CompiledWord { text: string; whole: boolean }

const compiled = new WeakMap<object, Array<readonly [string, CompiledWord[]]>>();

const compile = <T extends string>(table: WordTable<T>): Array<readonly [T, CompiledWord[]]> => {
  const hit = compiled.get(table);
  if (hit) return hit as Array<readonly [T, CompiledWord[]]>;
  const out = table.map(([value, words]) => [
    value,
    words.map((w) => {
      const whole = w.endsWith('$');
      return { text: foldWords(whole ? w.slice(0, -1) : w), whole };
    }),
  ] as const);
  compiled.set(table, out);
  return out;
};

/** Folded, with everything that isn't a letter or digit turned into single spaces. */
const foldWords = (s: string): string => foldText(s).replace(/[^\p{L}\d]+/gu, ' ').trim();

/** The first value in `table` one of whose words is in `text`, or undefined. */
export const matchWord = <T extends string>(text: string, table: WordTable<T>): T | undefined => {
  const hay = ` ${foldWords(text)} `;
  if (hay.trim() === '') return undefined;
  for (const [value, words] of compile(table)) {
    for (const w of words) {
      if (hay.includes(w.whole ? ` ${w.text} ` : ` ${w.text}`)) return value;
    }
  }
  return undefined;
};
