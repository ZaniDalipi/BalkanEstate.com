import React, { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { preloadRoute } from '@/app/navigation/routePreload';
import { formatPrice } from '@/src/shared/utils/currency';
import { canonicalPlaceName } from '@/shared/geo';
import { SoftIcon } from '@/src/shared/illustrations';
import { cardFlags } from '../../../domain/cardFlags';
import { cardImageUrls } from '../../../domain/cardPrice';
import { cardAltText, cardTitle } from '../../../domain/cardText';
import { cardTone } from './cardTone';
import { useCardCarousel } from './useCardCarousel';
import { useNeighborPreload } from './useNeighborPreload';
import { useDetailWarmup } from './useDetailWarmup';
import CardImageCarousel from './CardImageCarousel';
import ViewTypePill from './ViewTypePill';
import CardBadges from './CardBadges';
import FavoriteButton from './FavoriteButton';
import CardPrice from './CardPrice';
import CardStats from './CardStats';
import LuxuryExtras from './LuxuryExtras';
import SellerRow from './SellerRow';
import CompareButton from './CompareButton';
import type { useCardActions } from './useCardActions';

const NO_SELLER = { type: 'private' as const, name: '', phone: '' };

export interface PropertyCardBodyProps {
  property: Property;
  isFavorited: boolean;
  isInComparison: boolean;
  showCompareButton?: boolean;
  priority?: boolean;
  wide?: boolean;
  actions: ReturnType<typeof useCardActions>;
}

/**
 * The card itself. It reads no app state, and it is memoised, so it re-renders only when
 * its own props change (not on every saved-homes or comparison change elsewhere).
 */
const PropertyCardBody = memo<PropertyCardBodyProps>(({ property, isFavorited, isInComparison, showCompareButton, priority = false, wide = false, actions }) => {
  const { t } = useTranslation(['property', 'common']);
  const images = useMemo(
    () => cardImageUrls({ imageUrl: property.imageUrl, images: property.images }),
    [property.imageUrl, property.images],
  );
  const carousel = useCardCarousel(images.length);
  useNeighborPreload(images, carousel.index);
  const { warmHero, warmAll } = useDetailWarmup(property.imageUrl, property.images);

  const flags = cardFlags(property);
  const inactive = flags.isSold || flags.isRented;
  const city = property.city || 'Unknown';
  const country = property.country || 'Unknown';
  // `map.propertyTypes` is the complete list of type names; `types.*` lacks some
  // (a garage was "Property"), so fall back through it before the generic word.
  const typeLabel = t(`property:types.${property.propertyType}`, {
    defaultValue: t(`property:map.propertyTypes.${property.propertyType}`, { defaultValue: t('property:property') }),
  });
  const price = property.isNegotiable
    ? t('property:byNegotiation', 'By Negotiation')
    : formatPrice(property.price, property.country) + (flags.isRental ? '/mo' : '');

  return (
    <div
      className={`group property-card ${wide ? 'property-card--wide' : ''} bg-white rounded-2xl overflow-hidden border text-left w-full flex flex-col cursor-pointer isolate ${cardTone(flags, property.propertyType)} ${
        // Sold and rented listings keep the shadow but not the lift: they are there to be read.
        inactive ? '' : 'property-card--interactive'
      }`}
      onClick={actions.onCardClick}
      onContextMenu={actions.onContextMenu}
      // Fetch the detail chunk as soon as the card is under the cursor or finger, so the
      // page usually renders without a loader. preloadRoute is a no-op after the first call.
      onPointerEnter={() => { preloadRoute('propertyDetails'); warmHero(); }}
      onPointerDown={() => { preloadRoute('propertyDetails'); warmAll(); }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); actions.onCardClick(e); } }}
      // An article, not a button: a tap navigates. `data-pressable` gives it the same
      // press feedback as a real button without changing its role.
      role="article"
      tabIndex={0}
      data-pressable
      aria-label={`${property.title || typeLabel}, ${price}, ${city}, ${country}`}
    >
      <div className="relative overflow-hidden">
        <CardImageCarousel
          images={images}
          fallbackUrl={property.imageUrl}
          alt={cardAltText(property, typeLabel, flags.isRental)}
          priority={priority}
          inactive={inactive}
          carousel={carousel}
        />
        {flags.isLuxuryVilla && <ViewTypePill viewType={property.viewType} />}
        <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
          <CardBadges property={property} flags={flags} />
          <FavoriteButton isFavorited={isFavorited} onClick={actions.onFavoriteClick} />
        </div>
      </div>

      <div className="property-card__content relative p-2.5 sm:p-3.5 flex flex-col flex-grow bg-white">
        <div className="flex flex-col flex-grow">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="property-card__type bg-neutral-100 text-neutral-600 text-[11px] font-medium px-2 py-[3px] rounded-full">{typeLabel}</span>
            <CardPrice property={property} isRental={flags.isRental} isLuxuryVilla={flags.isLuxuryVilla} />
          </div>
          <h3 className="property-card__title text-sm sm:text-base font-bold text-neutral-900 mb-1.5 line-clamp-1 group-hover:text-primary transition-colors duration-[420ms] ease-out">
            {cardTitle(property, typeLabel, flags.isRental ? t('property:forRent', 'for Rent') : t('property:forSale', 'for Sale'))}
          </h3>

          <div className="property-card__location flex items-center gap-1.5 mb-3">
            <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
            <div className="text-xs sm:text-sm text-neutral-600 truncate flex items-center gap-1">
              <button onClick={(e) => actions.onLocationClick(e, 'city')} className="hover:text-primary hover:underline transition-colors cursor-pointer" aria-label={`View all properties in ${city}`}>
                {canonicalPlaceName(city)}
              </button>
              <span>,</span>
              <button onClick={(e) => actions.onLocationClick(e, 'country')} className="hover:text-primary hover:underline transition-colors cursor-pointer" aria-label={`View all properties in ${country}`}>
                {canonicalPlaceName(country)}
              </button>
            </div>
          </div>

          <CardStats property={property} />
          {flags.isLuxuryVilla && <LuxuryExtras property={property} />}
          <div className="flex-grow"></div>

          <div className="property-card__seller pt-3 border-t border-neutral-100">
            <SellerRow seller={property.seller || NO_SELLER} sellerId={property.sellerId} />
            {showCompareButton && <CompareButton isInComparison={isInComparison} onClick={actions.onCompareClick} />}
          </div>
        </div>
      </div>
    </div>
  );
});

PropertyCardBody.displayName = 'PropertyCardBody';

export default PropertyCardBody;
