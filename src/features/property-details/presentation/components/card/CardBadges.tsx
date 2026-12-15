import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { SoftIcon, ListingTypePicture } from '@/src/shared/illustrations';
import { ExternalSourceBadge } from '@/src/features/properties';
import { EventRibbon } from '@/src/features/listing-events';
import { resolveConstruction } from '@/shared/property/construction';
import { priceTrend, type CardFlags } from '../../../domain/cardFlags';
import { rentalDateLocale } from './rentalDateLocale';

const PILL = 'text-[10px] font-semibold px-2 py-[3px] rounded-full flex items-center gap-1';

const TIER_STYLE: Record<string, string> = {
  premium: 'bg-gradient-to-r from-amber-500 to-orange-400 animate-pulse',
  highlight: 'bg-gradient-to-r from-sky-500 to-cyan-400',
  featured: 'bg-gradient-to-r from-violet-500 to-purple-400',
};
const TIER_ICON = { premium: 'crown', highlight: 'diamond', featured: 'star' } as const;

interface CardBadgesProps {
  property: Property;
  flags: CardFlags;
}

/** The badges down the photo's left edge: deal type, status, price change, promotion, tour, source. */
const CardBadges: React.FC<CardBadgesProps> = ({ property, flags }) => {
  const { t, i18n } = useTranslation(['property', 'rental']);
  const { isSold, isRented, isRental, isNew, isActivelyPromoted, promotionTier, isLuxuryVilla } = flags;
  const active = !isSold && !isRented;
  const trend = priceTrend(property);
  const construction = resolveConstruction(property);

  return (
    // items-start: each badge hugs its text, so a long one (an auction ribbon)
    // does not stretch the others into wide bars.
    <div className="flex min-w-0 flex-col items-start gap-1.5">
      {isLuxuryVilla ? (
        <div className="bg-gradient-to-r from-[#FFA500] to-[#E8940A] text-white text-[10px] font-bold px-2 py-[3px] rounded-full flex items-center gap-1 shadow-sm">
          <span className="text-[8px] leading-none">✦</span>
          {t('property:ui.propertyCard.luxuryVilla', 'LUXURY VILLA')}
        </div>
      ) : isRental ? (
        <div className={`bg-blue-500/85 backdrop-blur-sm text-white ${PILL}`}>
          <ListingTypePicture type="rent" className="w-3.5 h-3.5" />
          {t('property:forRent', 'FOR RENT').toUpperCase()}
        </div>
      ) : (
        <div className={`bg-emerald-500/85 backdrop-blur-sm text-white ${PILL}`}>
          <ListingTypePicture type="sale" className="w-3.5 h-3.5" />
          {t('property:forSale', 'FOR SALE').toUpperCase()}
        </div>
      )}

      {isSold && (
        <div className={`bg-red-500/85 backdrop-blur-sm text-white ${PILL}`}>
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
          {t('property:sold').toUpperCase()}
        </div>
      )}

      {isRented && (
        <div className={`bg-orange-500/85 backdrop-blur-sm text-white ${PILL}`}>
          <span className="w-1.5 h-1.5 bg-white rounded-full" />
          {property.rentedUntil
            ? t('rental:status.availableBadge', { date: new Date(property.rentedUntil).toLocaleDateString(rentalDateLocale(i18n.language), { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase() })
            : t('property:rented', 'RENTED').toUpperCase()}
        </div>
      )}

      {active && trend === 'down' && (
        <div className={`bg-red-500/90 backdrop-blur-sm text-white ${PILL}`}>
          <SoftIcon name="trendDown" className="w-4 h-4" />
          {t('property:priceDrop', 'PRICE DROP').toUpperCase()}
        </div>
      )}

      {active && trend === 'up' && (
        <div className={`bg-amber-500/90 backdrop-blur-sm text-white ${PILL}`}>
          <SoftIcon name="trendUp" className="w-4 h-4" />
          {t('property:priceUp', 'PRICE UP').toUpperCase()}
        </div>
      )}

      {active && isNew && !isActivelyPromoted && (
        <div className={`bg-emerald-500/85 backdrop-blur-sm text-white ${PILL}`}>
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
          </span>
          {t('property:status.new').toUpperCase()}
        </div>
      )}

      {/* Open house / auction — only when the owner planned one */}
      {active && <EventRibbon property={property} className="self-start" />}

      {!isSold && isActivelyPromoted && promotionTier && (
        <div className={`text-white ${PILL} ${TIER_STYLE[promotionTier] ?? 'bg-neutral-500/85'}`}>
          <SoftIcon name={TIER_ICON[promotionTier as keyof typeof TIER_ICON] ?? 'sparkles'} className="w-4 h-4" />
          {promotionTier === 'premium' && t('property:map.tiers.premium', 'PREMIUM').toUpperCase()}
          {promotionTier === 'highlight' && t('property:map.tiers.highlight', 'HIGHLIGHT').toUpperCase()}
          {promotionTier === 'featured' && t('property:map.tiers.featured', 'FEATURED').toUpperCase()}
          {promotionTier === 'standard' && t('property:ui.propertyCard.promoted', 'PROMOTED')}
        </div>
      )}

      {!isSold && isActivelyPromoted && property.hasUrgentBadge && (
        <div className={`bg-red-500/90 backdrop-blur-sm text-white ${PILL} animate-pulse`}>
          <SoftIcon name="flame" className="w-4 h-4" /> {t('property:status.urgent').toUpperCase()}
        </div>
      )}

      {/* Under construction: reads the resolved state, so a listing whose promised
          year is missing or past still says what it is, without the date. */}
      {active && construction.status === 'under-construction' && (
        <div className={`bg-amber-500/90 backdrop-blur-sm text-white ${PILL}`}>
          <SoftIcon name="crane" className="w-4 h-4" />
          {construction.expectedYear
            ? t('property:status.completionYear', { year: construction.expectedYear, defaultValue: 'READY {{year}}' }).toUpperCase()
            : t('property:status.underConstruction', 'UNDER CONSTRUCTION').toUpperCase()}
        </div>
      )}

      {property.virtualTour360Url && (
        <div className={`bg-purple-500/85 backdrop-blur-sm text-white ${PILL}`}>
          <span>360°</span>
        </div>
      )}

      {property.source && <ExternalSourceBadge source={property.source} sourceUrl={property.sourceUrl} />}
    </div>
  );
};

export default CardBadges;
