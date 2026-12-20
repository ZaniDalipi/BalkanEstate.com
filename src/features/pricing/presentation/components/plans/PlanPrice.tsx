import React from 'react';
import { discounted } from '../../../domain/gameDiscount';
import type { PricingT } from '../shared/pricingT';

/** A plan's price, struck through with the discounted price when a game code applies. */
const PlanPrice: React.FC<{ price: number; percent: number; period: string; t: PricingT }> = ({ price, percent, period, t }) => (
  <div className="mt-6">
    {percent > 0 ? (
      <>
        <span className="text-2xl font-bold text-gray-400 line-through mr-2">€{price}</span>
        <span className="text-5xl font-extrabold text-red-600">€{discounted(price, percent)}</span>
        <span className="text-lg text-gray-600">{period}</span>
        <p className="mt-1 text-sm font-bold text-red-600">
          {t('pricing:discount.off', '{{percent}}% OFF', { percent })}
        </p>
      </>
    ) : (
      <>
        <span className="text-5xl font-extrabold text-gray-900">€{price}</span>
        <span className="text-lg text-gray-600">{period}</span>
      </>
    )}
  </div>
);

export default PlanPrice;
