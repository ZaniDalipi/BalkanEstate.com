import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatPrice } from '@/src/shared/utils/currency';
import { getPriceReductionInfo } from '@/src/shared/utils/priceUtils';
import { rentPeriodSuffix } from '../../../../domain/listingFacts';

/** "By negotiation", or the price (per period for rentals) with any cut or rise against the earlier price. */
export const PriceLine: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['property', 'agents']);

  if (property.isNegotiable) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 text-lg sm:text-xl lg:text-2xl font-bold px-4 py-2 rounded-xl border border-amber-200">
          <SoftIcon name="chat" className="w-6 h-6 sm:w-7 sm:h-7" />
          {t('property:byNegotiation', 'By Negotiation')}
        </span>
      </div>
    );
  }
  const priceInfo = getPriceReductionInfo(property);
  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-neutral-900">
        {formatPrice(property.price, property.country)}
        {property.listingType === 'rent' && (
          <span className="text-base sm:text-lg font-normal text-neutral-400">
            /{rentPeriodSuffix(property.rentPeriod)}
          </span>
        )}
      </p>
      {priceInfo.hasReduction && (
        <>
          <span className="text-base sm:text-lg text-neutral-400 line-through">
            {formatPrice(priceInfo.originalPrice, property.country)}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-600 text-xs sm:text-sm font-semibold">
            <SoftIcon name="trendDown" className="w-4 h-4" />
            -{priceInfo.discountPercentage}%
          </span>
        </>
      )}
      {priceInfo.hasIncrease && (
        <>
          <span className="text-base sm:text-lg text-neutral-400 line-through">
            {formatPrice(priceInfo.originalPrice, property.country)}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs sm:text-sm font-semibold">
            <SoftIcon name="trendUp" className="w-4 h-4" />
            +{priceInfo.increasePercentage}%
          </span>
        </>
      )}
    </div>
  );
};
