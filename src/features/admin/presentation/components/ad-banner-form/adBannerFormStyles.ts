import type { AdBannerFormData } from '../../hooks/useAdBannerManager';

/** Writes one field of the ad-banner form. */
export type SetAdField = <K extends keyof AdBannerFormData>(key: K, value: AdBannerFormData[K]) => void;

export const labelCls = 'block text-sm font-medium text-gray-700 mb-1';
export const hintCls = 'text-xs text-gray-400 mt-1';
export const inputCls =
  'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none';

/** Recommended creative dimensions (px) per placement — drives the preview aspect + size check. */
export const RECOMMENDED_DIMS: Record<string, { w: number; h: number; label: string }> = {
  'in-content': { w: 970, h: 250, label: '970 × 250 — billboard leaderboard' },
  'sticky-bottom': { w: 970, h: 90, label: '970 × 90 — leaderboard' },
  'sticky-top': { w: 970, h: 90, label: '970 × 90 — leaderboard' },
  header: { w: 970, h: 90, label: '970 × 90 — leaderboard' },
  sidebar: { w: 300, h: 600, label: '300 × 600 — half-page (tall)' },
  footer: { w: 970, h: 250, label: '970 × 250 — billboard' },
};
