/** Room styler rules: the monthly quota, the style sets and the saved file name. Pure. */
import { EXTERIOR_STYLE_OPTIONS, ROOM_STYLE_OPTIONS, type RoomStyleOption } from './roomStyles';

/** The visitor's restyles this month; -1 means unlimited. */
export interface RoomStyleUsage {
  used: number;
  limit: number;       // -1 = unlimited
  remaining: number;   // -1 = unlimited
  resetDate: string;
  isPremium: boolean;
}

/** A restyled photo, as a base64 data URL. */
export interface RoomStyleResponse {
  imageDataUrl: string;
  style: string;
}

export type StylerMode = 'interior' | 'exterior';

export const stylesFor = (mode: StylerMode): RoomStyleOption[] =>
  mode === 'exterior' ? EXTERIOR_STYLE_OPTIONS : ROOM_STYLE_OPTIONS;

export const isUnlimited = (usage?: RoomStyleUsage): boolean => usage?.limit === -1;

/** True once a limited plan has no restyles left this month. */
export const isQuotaExhausted = (usage?: RoomStyleUsage): boolean =>
  !!usage && usage.limit !== -1 && usage.remaining <= 0;

/** A failed restyle whose message is about the limit gets the upgrade offer, not a plain error. */
export const isLimitMessage = (message: string | null): boolean => !!message?.toLowerCase().includes('limit');

/** `balkanestate-<style>.<ext>`, the extension taken from the data URL (jpeg → jpg, else png). */
export function downloadFileName(dataUrl: string, style: string): string {
  const ext = dataUrl.match(/^data:image\/(\w+)/)?.[1]?.replace('jpeg', 'jpg') || 'png';
  return `balkanestate-${style}.${ext}`;
}
