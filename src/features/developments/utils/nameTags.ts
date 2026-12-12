import type { Hotspot } from '../types';

/**
 * Size of a name tag or entrance pin inside the zoomed picture: 1 ÷ zoom, so it keeps its normal size on
 * screen while the picture grows under it (at 4× zoom a tag is drawn at ¼ and reads like it did unzoomed).
 */
export const tagScale = (zoom: number): number => 1 / Math.max(1, Number.isFinite(zoom) ? zoom : 1);

/** Whether a picture has building name tags, so the "Show names" switch is worth offering. */
export const hasNameTags = (hotspots: readonly Pick<Hotspot, 'linkType'>[]): boolean =>
  hotspots.some((h) => h.linkType === 'building');
