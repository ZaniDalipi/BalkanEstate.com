/** The picker's colours and icons per tier. */
import type { SoftIconName } from '@/src/shared/illustrations';
import type { PromotionTierType } from '../../../domain/promotionTypes';

/** Colours of the extension and urgent-badge screens, by the running promotion's tier. */
export interface ExtensionTierStyle {
  headerGradient: string;
  iconBg: string;
  lightBg: string;
  border: string;
  selectedBorder: string;
  text: string;
  selectedBg: string;
  tierName: string;
}

export const extensionTierStyles: Record<PromotionTierType, ExtensionTierStyle> = {
  featured: {
    headerGradient: 'bg-primary', iconBg: 'bg-primary', lightBg: 'bg-blue-50', border: 'border-violet-200',
    selectedBorder: 'border-violet-500', text: 'text-violet-600', selectedBg: 'bg-blue-100', tierName: 'Featured',
  },
  highlight: {
    headerGradient: 'bg-primary', iconBg: 'bg-primary', lightBg: 'bg-blue-50', border: 'border-sky-200',
    selectedBorder: 'border-sky-500', text: 'text-sky-600', selectedBg: 'bg-blue-100', tierName: 'Highlight',
  },
  premium: {
    headerGradient: 'bg-amber-500', iconBg: 'bg-amber-500', lightBg: 'bg-amber-50', border: 'border-amber-200',
    selectedBorder: 'border-amber-500', text: 'text-amber-600', selectedBg: 'bg-amber-100', tierName: 'Premium',
  },
};

/** The tier cards' colours. */
export const tierCardStyles: Record<PromotionTierType, {
  gradient: string; borderSelected: string; borderDefault: string; shadowSelected: string; iconBg: string; checkmark: string; badge: string;
}> = {
  featured: {
    gradient: 'bg-blue-50', borderSelected: 'border-violet-500', borderDefault: 'border-violet-200',
    shadowSelected: 'shadow-[0_0_20px_rgba(124,58,237,0.3)]', iconBg: 'bg-primary', checkmark: 'text-violet-500', badge: 'bg-violet-500',
  },
  highlight: {
    gradient: 'bg-blue-50', borderSelected: 'border-sky-500', borderDefault: 'border-sky-200',
    shadowSelected: 'shadow-[0_0_20px_rgba(14,165,233,0.3)]', iconBg: 'bg-primary', checkmark: 'text-sky-500', badge: 'bg-sky-500',
  },
  premium: {
    gradient: 'bg-amber-50', borderSelected: 'border-amber-500', borderDefault: 'border-amber-200',
    shadowSelected: 'shadow-[0_0_20px_rgba(245,158,11,0.3)]', iconBg: 'bg-amber-500', checkmark: 'text-amber-500', badge: 'bg-amber-500',
  },
};

export const TIER_ICONS: Record<PromotionTierType, SoftIconName> = {
  featured: 'star',
  highlight: 'diamond',
  premium: 'crown',
};
