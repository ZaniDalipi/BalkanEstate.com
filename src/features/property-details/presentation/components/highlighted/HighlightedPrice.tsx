import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatPrice } from '@/src/shared/utils/currency';
import { pricePerDay, pricePerSquareMetre } from '../../../domain/cardPrice';

interface Props {
  property: Property;
  propertyTypeLabel: string;
}

/** Price (or "by negotiation") with its per-day or per-m² line, and the type pill. */
const HighlightedPrice: React.FC<Props> = ({ property, propertyTypeLabel }) => {
  const { t } = useTranslation(['property', 'common', 'rental']);
  const isRental = (property.listingType || 'sale') === 'rent';
  const perDay = pricePerDay(property);
  const perSqm = pricePerSquareMetre(property);
  return (
    <div className="flex items-center justify-between gap-2 mb-2">
      <div>
        {property.isNegotiable ? (
          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 text-xs md:text-sm font-semibold px-2 py-1 rounded-full border border-amber-200">
            <SoftIcon name="chat" className="w-4 h-4 md:w-5 md:h-5" />
            {t('property:byNegotiation', 'By Negotiation')}
          </span>
        ) : (
          <>
            <span className="text-primary text-base md:text-lg font-bold tracking-tight">
              {formatPrice(property.price, property.country)}
              {isRental && <span className="text-xs font-normal text-neutral-400">/{property.rentPeriod === 'weekly' ? t('common:wk', 'wk') : property.rentPeriod === 'daily' ? t('common:day', 'day') : t('common:mo', 'mo')}</span>}
            </span>
            {isRental ? (
              perDay !== null && (
                <p className="text-[11px] text-neutral-400 font-medium">
                  {formatPrice(perDay, property.country)}{t('rental:perDay', '/day')}
                </p>
              )
            ) : (
              perSqm !== null && (
                <p className="text-[11px] text-neutral-400 font-medium">
                  {formatPrice(perSqm, property.country)} {t('property:ui.highlightedPropertyCard.perM', 'per m²')}
                </p>
              )
            )}
          </>
        )}
      </div>
      <span className="bg-neutral-100 text-neutral-600 text-[11px] font-medium px-2.5 py-[3px] rounded-full">
        {propertyTypeLabel}
      </span>
    </div>
  );
};

export default HighlightedPrice;
