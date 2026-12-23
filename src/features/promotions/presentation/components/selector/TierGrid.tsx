import React from 'react';
import type { PromotionTiersResponse } from '@/src/shared/types';
import { PROMOTION_TIERS, type PromotionDuration, type PromotionTierType } from '../../../domain/promotionTypes';
import { tierPrice } from '../../../domain/promotionPricing';
import PromotionTierCard from './PromotionTierCard';

interface TierGridProps {
  tiersData: PromotionTiersResponse;
  selectedTier: PromotionTierType | null;
  selectedDuration: PromotionDuration;
  onSelect: (tier: PromotionTierType) => void;
  className: string;
  /** Compact cards marking the current tier and the upgrades. */
  compactFor?: { currentTier?: PromotionTierType };
}

/** The three tier cards, priced for the chosen length. */
const TierGrid: React.FC<TierGridProps> = ({ tiersData, selectedTier, selectedDuration, onSelect, className, compactFor }) => (
  <div className={className}>
    {PROMOTION_TIERS.map((tierId) => (
      <PromotionTierCard
        key={tierId}
        tierId={tierId}
        tier={tiersData.tiers[tierId]}
        isSelected={selectedTier === tierId}
        selectedDuration={selectedDuration}
        price={tierPrice(tiersData.pricing, tierId, selectedDuration)}
        onSelect={onSelect}
        {...(compactFor ? { variant: 'compact' as const, currentTier: compactFor.currentTier } : {})}
      />
    ))}
  </div>
);

export default TierGrid;
