import type { SoftIconName } from '@/src/shared/illustrations';

// Tier badge configurations for popup
// Premium = Gold (1st), Highlight = Light Blue (2nd), Featured = Dark Purple (3rd)
export const POPUP_TIER_CONFIG: Record<string, { bg: string; border: string; icon: SoftIconName }> = {
  premium: { bg: 'bg-amber-500', border: 'border-amber-400', icon: 'crown' },
  highlight: { bg: 'bg-primary', border: 'border-sky-400', icon: 'diamond' },
  featured: { bg: 'bg-primary', border: 'border-violet-500', icon: 'star' },
  standard: { bg: 'bg-gradient-to-r from-gray-500 to-gray-600', border: 'border-gray-300', icon: 'star' },
};

export type PopupTier = (typeof POPUP_TIER_CONFIG)[string];
