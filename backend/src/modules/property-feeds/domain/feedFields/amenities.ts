import { splitJoinedList } from '../attributes/joinedValues';

/** Amenities as names: plain strings, or schema.org amenityFeature objects ({ name, value }). */
export const amenityNames = (value: unknown): string[] =>
  (Array.isArray(value) ? value : typeof value === 'string' ? splitJoinedList(value) : []).flatMap((a): string[] => {
    if (typeof a === 'string') return [a];
    if (a && typeof a === 'object') {
      const o = a as { name?: unknown; value?: unknown };
      if (o.value === false) return [];
      return typeof o.name === 'string' ? [o.name] : [];
    }
    return [];
  });

export const categorizeAmenities = (amenities: unknown[]): string[] => {
  if (!Array.isArray(amenities)) return [];

  const AMENITY_KEYWORDS: Record<string, string[]> = {
    'balcony': ['balkon', 'balcony', 'terassa', 'terrace', 'veranda'],
    'parking': ['parking', 'parkiraliste', 'garage', 'garaza', 'lot', 'spaces'],
    'pool': ['pool', 'swimming', 'bazen', 'bazin', 'bazenit'],
    'garden': ['garden', 'yard', 'basta', 'bašta', 'dvoriste', 'dvorište'],
    'gym': ['gym', 'fitness', 'teretana', 'tererana'],
    'security': ['security', 'guard', 'zaštita', 'brvar', 'alarma', 'alarm'],
    'elevator': ['elevator', 'lift', 'asansor', 'lift'],
    'laundry': ['laundry', 'pranje', 'vešeraj', 'vešeraj'],
    'dishwasher': ['dishwasher', 'mašina za sudove'],
    'central_heating': ['central heating', 'centralno grijanje', 'zentrale heizung', 'centralino otopljavanje'],
    'ac': ['air conditioning', 'ac', 'klima', 'klimatizacija', 'klime'],
    'furnished': ['furnished', 'namesten', 'mebliran', 'möbliert'],
    'internet': ['internet', 'wifi', 'wi-fi', 'broadband'],
    'pets': ['pets', 'pet friendly', 'ljubimci', 'haustiere'],
  };

  const normalized: Set<string> = new Set();

  for (const item of amenities) {
    const str = String(item).toLowerCase().trim();
    if (!str) continue;

    // Check if it's already a known amenity key
    if (Object.keys(AMENITY_KEYWORDS).includes(str)) {
      normalized.add(str);
      continue;
    }

    // Try to match against known keywords with word-boundary check to avoid
    // false positives like "pool" matching "poolhouse".
    for (const [key, keywords] of Object.entries(AMENITY_KEYWORDS)) {
      if (keywords.some(kw => {
        const i = str.indexOf(kw);
        if (i === -1) return false;
        const before = i === 0 || !/[a-z0-9]/i.test(str[i - 1]);
        const after = i + kw.length >= str.length || !/[a-z0-9]/i.test(str[i + kw.length]);
        return before && after;
      })) {
        normalized.add(key);
        break;
      }
    }

    // If no match, keep the original (trimmed/lowercased) as a custom amenity
    if (!normalized.has(str) && str.length < 50) {
      normalized.add(str);
    }
  }

  return Array.from(normalized);
};
