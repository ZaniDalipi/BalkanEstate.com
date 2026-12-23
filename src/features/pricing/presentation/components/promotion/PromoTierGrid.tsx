import React from 'react';
import PromoTierCard, { type PromoTierStyle } from './PromoTierCard';
import type { PromoDuration, PromoTier } from '../../../domain/pricingTypes';
import type { PricingT } from '../shared/pricingT';

const STYLES: Record<PromoTier, PromoTierStyle> = {
  featured: {
    selected: 'bg-purple-100 border-2 border-purple-400 shadow-md scale-[1.02]',
    idle: 'bg-blue-50 border border-purple-200 hover:shadow-lg hover:scale-[1.01]',
    price: 'text-purple-600',
    check: 'text-purple-500',
  },
  highlight: {
    selected: 'bg-cyan-100 border-2 border-cyan-400 shadow-md scale-[1.02]',
    idle: 'bg-blue-50 border-2 border-cyan-300 hover:shadow-lg hover:scale-[1.01]',
    price: 'text-cyan-600',
    check: 'text-cyan-500',
  },
  premium: {
    selected: 'bg-amber-100 border-2 border-amber-400 shadow-md scale-[1.02]',
    idle: 'bg-amber-50 border border-amber-200 hover:shadow-lg hover:scale-[1.01]',
    price: 'text-amber-600',
    check: 'text-amber-500',
  },
};

interface Props {
  t: PricingT;
  selectedTier: PromoTier | null;
  duration: PromoDuration;
  priceOf: (tier: string, duration: number) => number;
  onPick: (tier: PromoTier) => void;
}

/** The three promotion tiers with their prices for the chosen duration. */
const PromoTierGrid: React.FC<Props> = ({ t, selectedTier, duration, priceOf, onPick }) => {
  const durationLabel = `${duration} ${t('pricing:listing.days', 'days')}`;
  const card = (tier: PromoTier, title: string, description: string, features: string[], badge?: string) => (
    <PromoTierCard
      title={title}
      description={description}
      features={features}
      price={priceOf(tier, duration)}
      durationLabel={durationLabel}
      isSelected={selectedTier === tier}
      style={STYLES[tier]}
      badge={badge}
      onClick={() => onPick(tier)}
    />
  );
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {card('featured', t('pricing:listing.tiers.featured.title', 'Featured'), t('pricing:listing.tiers.featured.description', 'Priority in search'), [
        t('pricing:listing.tiers.featured.topOfSearch', 'Top of search'),
        t('pricing:listing.tiers.featured.featuredBadge', 'Featured badge'),
        t('pricing:listing.tiers.featured.visibility', 'More visibility than a standard listing'),
      ])}
      {card('highlight', t('pricing:listing.tiers.highlight.title', 'Highlight'), t('pricing:listing.tiers.highlight.description', 'Stand out'), [
        t('pricing:listing.tiers.highlight.featuredBenefits', 'Featured benefits'),
        t('pricing:listing.tiers.highlight.coloredHighlight', 'Colored highlight'),
        t('pricing:listing.tiers.highlight.visibility', 'More visibility than a standard listing'),
      ], t('pricing:badges.popular', 'Popular'))}
      {card('premium', t('pricing:listing.tiers.premium.title', 'Premium'), t('pricing:listing.tiers.premium.description', 'Homepage featured'), [
        t('pricing:listing.tiers.premium.highlightBenefits', 'Highlight benefits'),
        t('pricing:listing.tiers.premium.homepageCarousel', 'Homepage carousel'),
        t('pricing:listing.tiers.premium.visibility', 'Our highest visibility'),
      ])}
    </div>
  );
};

export default PromoTierGrid;
