
export const parseInt0 = (input: unknown): number | null => {
  if (input == null) return null;
  if (typeof input === 'number') return Math.trunc(input);
  const m = String(input).match(/-?\d+/);
  return m ? parseInt(m[0], 10) : null;
};

export const parseFloatLoose = (input: unknown): number | null => {
  if (input == null) return null;
  if (typeof input === 'number' && Number.isFinite(input)) return input;
  const cleaned = String(input).replace(',', '.').match(/-?\d+(?:\.\d+)?/);
  return cleaned ? parseFloat(cleaned[0]) : null;
};

// Strict extraction with word boundaries + plausible numeric ranges. Conservative
// on purpose — we'd rather leave a field unknown than fabricate one. False
// positives end up as wrong data on the public listing page.
export const extractBedsFromText = (text: unknown): number | null => {
  if (!text || typeof text !== 'string') return null;
  const t = text.replace(/\s+/g, ' ');
  const patterns = [
    /(?<![.\d])(\d{1,2})\s*(?:bed(?:room)?s?|spava[cć][ae]\s*sobe?|soba|sobi|sobe|spalni[ce]?|стаи|соби|спалн[яи]|chambre[s]?|habitaci[oó]n(?:es)?|zimmer|schlafzimmer|camera(?:\s+da\s+letto)?|camere|szoba|hálószoba|υπνοδωμάτι[αo]|dormitor(?:e|oa)?)\b/i,
    /\b(?:bed(?:room)?s?|soba|sobi|sobe|spalni[ce]?|chambre|habitaci[oó]n|zimmer|camera|szoba|υπνοδωμάτι[αo]|dormitor)\s*[:#=]\s*(\d{1,2})\b/i,
  ];
  for (const pattern of patterns) {
    const match = t.match(pattern);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (num >= 1 && num <= 15) return num;
    }
  }
  return null;
};

export const extractBathsFromText = (text: unknown): number | null => {
  if (!text || typeof text !== 'string') return null;
  const t = text.replace(/\s+/g, ' ');
  // `wc` removed — it appears in slugs/IDs and false-matches constantly.
  const patterns = [
    /(?<![.\d])(\d{1,2})\s*(?:bath(?:room)?s?|kupatil[ao]?|baie|bai|bagn[oi]|badeziemmer|fürdő\w*|μπάνι[οα]?|toalet|тоалет|купатил[оа]?|баня)\b/i,
    /\b(?:bath(?:room)?s?|kupatil[ao]?|baie|bagno)\s*[:#=]\s*(\d{1,2})\b/i,
  ];
  for (const pattern of patterns) {
    const match = t.match(pattern);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (num >= 1 && num <= 10) return num;
    }
  }
  return null;
};

export const extractSqftFromText = (text: unknown): number | null => {
  if (!text || typeof text !== 'string') return null;
  const t = text.replace(/\s+/g, ' ');
  // Remove space-as-thousands-separator adjacent to digits (e.g. "1 500 m²" → "1500 m²")
  const tClean = t.replace(/(\d) (\d{3})\b/g, '$1$2').replace(/(\d) (\d{3})\b/g, '$1$2');
  // m² requires a digit-then-unit shape and rejects letter prefixes (e.g. "M2 engine")
  const patterns = [
    /(?<![A-Za-z])(\d{2,5}(?:[.,]\d{1,2})?)\s*(?:m²|m2|sqm|sq\.?\s*m\.?|square\s*meters?|qm|kvadrata?|mp|mq)\b/i,
    /(?<![A-Za-z])(\d{2,5}(?:[.,]\d{1,2})?)\s*(?:sq\s*ft|sqft|ft²)\b/i,
  ];
  for (const pattern of patterns) {
    const match = tClean.match(pattern);
    if (match && match[1]) {
      const num = parseFloat(match[1].replace(',', '.'));
      // Realistic property areas: 10 m² (tiny studio) to 50,000 m² (large estate)
      if (Number.isFinite(num) && num >= 10 && num <= 50_000) return num;
    }
  }
  return null;
};
