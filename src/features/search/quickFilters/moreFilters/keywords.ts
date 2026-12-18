/** The longest keyword kept; anything longer is pasted text, not a keyword. */
const MAX_LENGTH = 40;
/** The most keywords one search carries. */
export const MAX_KEYWORDS = 10;

/**
 * `current` with the comma-separated words of `typed` added: trimmed, without
 * repeats (case ignored) and within the limits. The same array when nothing new.
 */
export function addKeywords(current: string[], typed: string): string[] {
  const seen = new Set(current.map((word) => word.toLowerCase()));
  const added: string[] = [];
  for (const raw of typed.split(',')) {
    const word = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_LENGTH);
    if (!word || seen.has(word.toLowerCase())) continue;
    seen.add(word.toLowerCase());
    added.push(word);
  }
  if (added.length === 0) return current;
  return [...current, ...added].slice(0, MAX_KEYWORDS);
}
