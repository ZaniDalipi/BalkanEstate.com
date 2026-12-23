import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePromotionPlans } from '../../hooks/usePricingData';
import { weeklyPromotionPrice } from '../../../domain/weeklyPromotionPrice';

interface PromotionWeeklyPriceProps {
  tier: 'highlight' | 'featured' | 'premium';
  className?: string;
}

/**
 * A promotion tier's live 7-day price ("€19 / 7 days"). Shimmers while the
 * plans load and shows nothing when the tier has no price, never a stale
 * figure typed into the translations.
 */
const PromotionWeeklyPrice: React.FC<PromotionWeeklyPriceProps> = ({ tier, className = '' }) => {
  const { t } = useTranslation('howItWorks');
  const { data: plans, isLoading } = usePromotionPlans();

  if (isLoading) {
    return <span aria-hidden="true" className={`inline-block h-5 w-24 rounded bg-current opacity-20 animate-shimmer ${className}`} />;
  }
  const price = weeklyPromotionPrice(plans, tier);
  if (price === null) return null;
  return (
    <p className={className}>
      €{price} / {t('howItWorks:sellers.promotions.featured.duration', { defaultValue: '7 days' })}
    </p>
  );
};

export default PromotionWeeklyPrice;
