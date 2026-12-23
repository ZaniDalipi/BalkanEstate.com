/**
 * Standard IAB display-ad units. Slots reserve the exact aspect ratio so the
 * layout doesn't shift and correctly-sized creatives fill edge to edge — the
 * same approach the major listing portals use.
 */
export const AD_FORMATS = {
  billboard: { w: 970, h: 250 },   // large in-content leaderboard
  leaderboard: { w: 728, h: 90 },  // classic thin leaderboard
  rectangle: { w: 300, h: 250 },   // medium rectangle (MPU)
  skyscraper: { w: 160, h: 600 },  // wide skyscraper (narrow side rail)
  halfpage: { w: 300, h: 600 },    // half-page (wide sidebar)
} as const;

export type AdFormat = keyof typeof AD_FORMATS;

/** Vertical units: the side rails. */
export const isTallFormat = (format: AdFormat): boolean => AD_FORMATS[format].h > AD_FORMATS[format].w;

/**
 * The aspect ratio and widest size of a booked banner's box.
 *
 * Once the creative has loaded, the box takes its shape, so the banner fills
 * it edge to edge instead of floating in blurred bars. Tall slots need this as
 * much as wide ones: a rail steps down to 160x600 on a normal desktop, and the
 * 300x600 creative everyone is told to supply is 1:2 — it cannot fill a 1:3.75
 * box. The floor of w/h keeps a tall box from growing taller than its unit;
 * the ceiling stops it turning wider than square. Wide boxes stay between
 * 1.5:1 and 8:1.
 */
export function bannerBox(format: AdFormat, imageAspect: number | null): { aspectRatio: string; maxWidth: number } {
  const { w, h } = AD_FORMATS[format];
  const unit = `${w} / ${h}`;
  if (isTallFormat(format)) {
    return { maxWidth: w, aspectRatio: imageAspect ? `${Math.min(Math.max(imageAspect, w / h), 1)}` : unit };
  }
  return { maxWidth: Math.max(w, 1000), aspectRatio: imageAspect ? `${Math.min(Math.max(imageAspect, 1.5), 8)}` : unit };
}

/** Width to ask the image service for: about twice the slot, for sharp hi-DPI screens. */
export const bannerImageWidth = (format: AdFormat): number => (isTallFormat(format) ? 700 : 1600);
