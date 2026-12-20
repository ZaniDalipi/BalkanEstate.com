import React from 'react';
import type { GameDiscount } from '../../../domain/gameDiscount';
import type { PricingT } from '../shared/pricingT';

/** The code won in the listing-limit game, applied at checkout. */
const GameDiscountBanner: React.FC<{ t: PricingT; discount: GameDiscount }> = ({ t, discount }) => (
  <div className="max-w-6xl mx-auto mb-8 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 sm:p-5 text-center">
    <p className="text-lg font-bold text-amber-900">
      {t('pricing:gameDiscount.title', 'You won {{percent}}% off!', { percent: discount.percent })}
    </p>
    <p className="text-sm text-amber-800 mt-1">
      {t('pricing:gameDiscount.description', 'Your code {{code}} is applied automatically at checkout on Pro and Enterprise plans.', { code: discount.code })}
      {discount.validUntil && (
        <> {t('pricing:gameDiscount.validUntil', 'Valid until {{date}}.', {
          date: new Date(discount.validUntil).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }),
        })}</>
      )}
    </p>
  </div>
);

export default GameDiscountBanner;
