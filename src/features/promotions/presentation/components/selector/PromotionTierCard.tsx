import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { PROMOTION_TIERS, type PromotionDuration, type PromotionTierType } from '../../../domain/promotionTypes';
import { TIER_ICONS, tierCardStyles } from './tierStyles';

export interface TierInfo {
  name: string;
  description?: string;
  features?: (string | { name: string; included?: boolean })[];
  highlight?: boolean;
}

export interface PromotionTierCardProps {
  tierId: PromotionTierType;
  tier: TierInfo;
  isSelected: boolean;
  selectedDuration: PromotionDuration;
  price: number;
  onSelect: (tierId: PromotionTierType) => void;
  variant?: 'default' | 'compact';
  /** Compact cards only: marks the current tier and the upgrades. */
  currentTier?: PromotionTierType;
}

const SelectedMark: React.FC<{ className: string; size: string; iconBg: string }> = ({ className, size, iconBg }) => (
  <div className={className}>
    <div className={`${size} ${iconBg} rounded-full flex items-center justify-center shadow-md`}>
      <svg className={size === 'w-6 h-6' ? 'w-3.5 h-3.5 text-white' : 'w-4 h-4 text-white'} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
      </svg>
    </div>
  </div>
);

const CompactTierCard: React.FC<PromotionTierCardProps> = ({ tierId, tier, isSelected, selectedDuration, price, onSelect, currentTier }) => {
  const { t } = useTranslation(['common']);
  const style = tierCardStyles[tierId];
  const isCurrent = currentTier === tierId;
  const isUpgrade = currentTier ? PROMOTION_TIERS.indexOf(tierId) > PROMOTION_TIERS.indexOf(currentTier) : true;

  return (
    <button
      onClick={() => onSelect(tierId)}
      className={`relative p-4 rounded-xl border-2 text-left transition-all duration-300 ${style.gradient} ${isSelected ? style.borderSelected : style.borderDefault} ${isSelected ? style.shadowSelected : ''} hover:scale-[1.02] ${isSelected ? 'scale-[1.02]' : ''}`}
    >
      {isCurrent && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gray-600 text-white text-xs font-bold px-3 py-1 rounded-full">
          {t('common:promotions.current', 'Current')}
        </div>
      )}
      {isUpgrade && !isCurrent && (
        <div className={`absolute -top-3 left-1/2 -translate-x-1/2 ${style.badge} text-white text-xs font-bold px-3 py-1 rounded-full`}>
          {t('common:promotions.upgrade', 'Upgrade')}
        </div>
      )}
      <div className="text-center pt-2">
        <SoftIcon name={TIER_ICONS[tierId]} className="inline-block w-12 h-12 mb-2" />
        <h3 className="text-base font-bold text-gray-900 mb-1">{tier.name}</h3>
        <div className="flex items-baseline justify-center gap-1">
          <span className="text-xl font-bold text-gray-900">€{price}</span>
          <span className="text-xs text-gray-500">/{selectedDuration}{t('common:promotions.daysShort', 'd')}</span>
        </div>
      </div>
      {isSelected && <SelectedMark className="absolute top-3 right-3" size="w-6 h-6" iconBg={style.iconBg} />}
    </button>
  );
};

const FullTierCard: React.FC<PromotionTierCardProps> = ({ tierId, tier, isSelected, selectedDuration, price, onSelect }) => {
  const { t } = useTranslation(['common']);
  const style = tierCardStyles[tierId];
  // Only what the tier includes: the list also names the extras it lacks, and a tick on those promised features the buyer would not get.
  const included = tier.features?.filter((feature) => typeof feature === 'string' || feature.included !== false);

  return (
    <button
      onClick={() => onSelect(tierId)}
      className={`relative p-5 rounded-2xl border-2 text-left transition-all duration-300 ${style.gradient} ${isSelected ? style.borderSelected : style.borderDefault} ${isSelected ? style.shadowSelected : ''} hover:scale-[1.02] ${isSelected ? 'scale-[1.02]' : ''} flex flex-col h-full`}
    >
      {tier.highlight && (
        <div className={`absolute -top-3 left-1/2 -translate-x-1/2 ${style.badge} text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg`}>
          {t('common:promotions.mostPopular', 'Most Popular')}
        </div>
      )}
      <div className="text-center mb-4 pt-2">
        <SoftIcon name={TIER_ICONS[tierId]} className="inline-block w-14 h-14 mb-3" />
        <h3 className="text-lg font-bold text-gray-900 mb-1">{tier.name}</h3>
        <div className="flex items-baseline justify-center gap-1">
          <span className="text-3xl font-bold text-gray-900">€{price}</span>
          <span className="text-sm text-gray-500">/{selectedDuration} {t('common:promotions.days', 'days')}</span>
        </div>
      </div>
      <p className="text-sm text-gray-600 mb-4 text-center">{tier.description}</p>
      <ul className="space-y-2 flex-grow">
        {included?.map((feature, idx) => (
          <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
            <span className={`${style.checkmark} font-bold mt-0.5 flex-shrink-0`}>{'\u2713'}</span>
            <span>{typeof feature === 'string' ? feature : feature.name}</span>
          </li>
        ))}
      </ul>
      {isSelected && <SelectedMark className="absolute top-4 right-4" size="w-7 h-7" iconBg={style.iconBg} />}
    </button>
  );
};

const PromotionTierCard: React.FC<PromotionTierCardProps> = (props) =>
  props.variant === 'compact' ? <CompactTierCard {...props} /> : <FullTierCard {...props} />;

export default React.memo(PromotionTierCard);
