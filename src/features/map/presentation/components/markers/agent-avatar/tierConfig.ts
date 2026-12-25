import type { SoftIconName } from '@/src/shared/illustrations';

export interface AgentTierConfig {
  color: string;
  gradient: string;
  icon: SoftIconName;
  label: string;
}

// Tier configuration with colors and labels
export const TIER_CONFIG: Record<string, AgentTierConfig> = {
  premium: {
    color: '#FFB800',
    gradient: 'bg-amber-500',
    icon: 'crown',
    label: 'Premium'
  },
  highlight: {
    color: '#0EA5E9',
    gradient: 'bg-primary',
    icon: 'diamond',
    label: 'Highlight'
  },
  featured: {
    color: '#7C3AED',
    gradient: 'bg-primary',
    icon: 'star',
    label: 'Featured'
  },
};

/** A promotion tier's look; no tier or an unknown one looks featured. */
export const tierConfigFor = (tier?: string): AgentTierConfig => TIER_CONFIG[tier || 'featured'] || TIER_CONFIG.featured;
