/**
 * Colours and labels of the neighbourhood map: one palette colour per area,
 * or a low → high heat scale when the official price is shown.
 */

/** 15 distinct, vibrant but not garish area colours. */
export const PALETTE = [
  '#e05c5c', '#e8773a', '#d4a012', '#4fa87a', '#3d9db5',
  '#5b6dd4', '#9655c7', '#c7407a', '#3ab5a8', '#a87d3a',
  '#6c5ce7', '#00897b', '#e67e22', '#8e44ad', '#2980b9',
] as const;

/** Heat scale for the official price mode. */
export const CHORO = { low: '#fde8d8', mid: '#f0842c', high: '#c0392b', noData: '#d9d9d9' } as const;

export function paletteColor(index: number): string {
  return PALETTE[index % PALETTE.length];
}

export function lerpHex(a: string, b: string, t: number): string {
  const p = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = p(a);
  const [r2, g2, b2] = p(b);
  return (
    '#' +
    Math.round(r1 + (r2 - r1) * t).toString(16).padStart(2, '0') +
    Math.round(g1 + (g2 - g1) * t).toString(16).padStart(2, '0') +
    Math.round(b1 + (b2 - b1) * t).toString(16).padStart(2, '0')
  );
}

export function priceToColor(price: number, min: number, max: number): string {
  if (max <= min) return CHORO.mid;
  const t = Math.max(0, Math.min(1, (price - min) / (max - min)));
  return t < 0.5
    ? lerpHex(CHORO.low, CHORO.mid, t * 2)
    : lerpHex(CHORO.mid, CHORO.high, (t - 0.5) * 2);
}

/** The heat scale's ends: the area prices widened to ±30 % of the city average. */
export function priceRange(prices: number[], cityAvgPricePerSqm: number): { min: number; max: number } {
  return {
    min: Math.min(...prices, cityAvgPricePerSqm * 0.7),
    max: Math.max(...prices, cityAvgPricePerSqm * 1.3),
  };
}

/** Anything beyond Latin Extended-B. */
export function isNonLatin(s: string): boolean {
  // eslint-disable-next-line no-control-regex
  return /[^\u0000-\u024f]/.test(s);
}

/**
 * A polygon's permanent label: the local name (how residents call it), the
 * Latin name under it when the local one is in another script, and the price.
 */
export function labelHtml(localName: string, nameEn: string | null, price: number | null): string {
  const showSub = nameEn && nameEn !== localName && isNonLatin(localName);
  const subStr = showSub ? `<div class="mlabel-sub">${nameEn}</div>` : '';
  const priceStr = price != null ? `<div class="mlabel-price">€${price.toLocaleString()}/m²</div>` : '';
  return `<div class="mlabel-name">${localName || nameEn || ''}</div>${subStr}${priceStr}`;
}
