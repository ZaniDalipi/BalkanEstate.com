import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { formatPrice } from '@/src/shared/utils/currency';
import { getPriceReductionInfo } from '@/src/shared/utils/priceUtils';
import { SoftIcon } from '@/src/shared/illustrations';
import { pricePerDay, pricePerSquareMetre } from '../../../domain/cardPrice';

interface CardPriceProps {
  property: Property;
  isRental: boolean;
  isLuxuryVilla: boolean;
}

const CHANGE_CHIP = 'text-xs font-semibold px-2 py-0.5 rounded-full flex items-center gap-0.5 whitespace-nowrap';

/** The card's price: by negotiation, or the price with its change and per-day or per-m² line. */
const CardPrice: React.FC<CardPriceProps> = ({ property, isRental, isLuxuryVilla }) => {
  const { t } = useTranslation(['property', 'rental', 'common']);

  if (property.isNegotiable) {
    return (
      <div className="text-right">
        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-full border border-amber-200">
          <SoftIcon name="chat" className="w-4 h-4 sm:w-5 sm:h-5" />
          {t('property:byNegotiation', 'By Negotiation')}
        </span>
      </div>
    );
  }

  const change = getPriceReductionInfo(property);
  const period = property.rentPeriod === 'weekly'
    ? t('common:wk', 'wk')
    : property.rentPeriod === 'daily' ? (isLuxuryVilla ? 'night' : t('common:day', 'day')) : t('common:mo', 'mo');
  const perDay = isRental ? pricePerDay(property) : null;
  const perM2 = isRental ? null : pricePerSquareMetre(property);

  return (
    <div className="text-right">
      <div className="flex items-center justify-end gap-1.5">
        {(change.hasReduction || change.hasIncrease) && (
          <span className="text-[11px] text-neutral-400 line-through">{formatPrice(change.originalPrice, property.country)}</span>
        )}
        <span className={`property-card__price text-sm sm:text-base font-bold tracking-tight ${isLuxuryVilla ? 'text-[#0252CD]' : 'text-primary'}`}>
          {formatPrice(property.price, property.country)}
          {isRental && <span className="text-[11px] font-normal text-neutral-400">/{period}</span>}
        </span>
        {change.hasReduction && (
          <span className={`bg-red-100 text-red-600 ${CHANGE_CHIP}`}>
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
            -{change.discountPercentage}%
          </span>
        )}
        {change.hasIncrease && (
          <span className={`bg-amber-100 text-amber-700 ${CHANGE_CHIP}`}>
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
            +{change.increasePercentage}%
          </span>
        )}
      </div>
      {perDay !== null && (
        <p className="text-[10px] text-neutral-400 font-medium">
          {formatPrice(perDay, property.country)}{t('rental:perDay', '/day')}
        </p>
      )}
      {perM2 !== null && (
        <p className="text-[10px] text-neutral-400 font-medium">
          {formatPrice(perM2, property.country)} {t('property:ui.propertyCard.perM', 'per m²')}
        </p>
      )}
    </div>
  );
};

export default CardPrice;
