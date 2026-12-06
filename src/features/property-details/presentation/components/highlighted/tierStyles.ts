import type { TFunction } from 'i18next';

/** Tier-specific card styles (glowing border, badge colour) and badge label. */
export function tierStyles(tier: string, t: TFunction) {
  switch (tier) {
    case 'premium':
      return {
        border: 'ring-2 ring-amber-400 border-amber-400',
        badge: 'bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-400',
        glow: 'shadow-[0_0_20px_rgba(255,184,0,0.4)] hover:shadow-[0_0_30px_rgba(255,184,0,0.6)]',
        label: t('property:map.tiers.premium', 'PREMIUM PREMIERE'),
      };
    case 'highlight':
      return {
        border: 'ring-2 ring-sky-400 border-sky-400',
        badge: 'bg-gradient-to-r from-sky-500 via-sky-400 to-cyan-400',
        glow: 'shadow-[0_0_20px_rgba(14,165,233,0.4)] hover:shadow-[0_0_30px_rgba(14,165,233,0.6)]',
        label: t('property:map.tiers.highlight', 'HIGHLIGHT'),
      };
    case 'featured':
      return {
        border: 'ring-2 ring-violet-500 border-violet-500',
        badge: 'bg-gradient-to-r from-violet-600 via-purple-500 to-violet-400',
        glow: 'shadow-[0_0_15px_rgba(124,58,237,0.35)] hover:shadow-[0_0_25px_rgba(124,58,237,0.5)]',
        label: t('property:map.tiers.featured', 'FEATURED'),
      };
    default:
      return {
        border: 'ring-1 ring-gray-300 border-gray-200',
        badge: 'bg-gradient-to-r from-gray-500 to-gray-600',
        glow: 'shadow-md hover:shadow-lg',
        label: 'PROMOTED',
      };
  }
}

export const tierIcon = (tier: string) =>
  tier === 'premium' ? 'crown' : tier === 'highlight' ? 'diamond' : tier === 'featured' ? 'star' : 'sparkles';
