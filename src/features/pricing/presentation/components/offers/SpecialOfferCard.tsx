import React from 'react';
import { Animated } from '@/src/shared/components/ui/Animations';
import { SoftIcon } from '@/src/shared/illustrations';
import { planIconName } from '../shared/planIcon';
import { daysLeft, offerColorPreset } from '../../../domain/offerColors';
import { offerPrice } from '../../../domain/promotionPricing';
import type { PromoDuration, PromotionPlan } from '../../../domain/pricingTypes';
import type { PricingT } from '../shared/pricingT';

interface Props {
  t: PricingT;
  offer: PromotionPlan;
  index: number;
  duration: PromoDuration;
  isSelected: boolean;
  onSelect: (offerId: string) => void;
}

/** One special offer: its label, price (with the struck-through original), features and countdown. */
const SpecialOfferCard: React.FC<Props> = ({ t, offer, index, duration, isSelected, onSelect }) => {
  const colors = offerColorPreset(offer.cardStyle);
  const isDarkTheme = (offer.cardStyle?.gradientFrom || '').includes('slate');
  const timeLeft = daysLeft(offer.availableTo, Date.now());
  const price = offerPrice(offer.pricing, duration);

  return (
    <Animated variant="fadeInUp" delay={index * 100}>
      <div
        onClick={() => onSelect(offer.id)}
        className={`relative rounded-2xl p-6 flex flex-col cursor-pointer transition-all duration-300 ${
          isSelected
            ? `${colors.cardBgSelected} border-2 ${colors.borderSelected} shadow-md scale-[1.02]`
            : `${colors.cardBg} border ${colors.border} hover:shadow-lg hover:scale-[1.01]`
        }`}
      >
        {offer.offerLabel && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <span className={`inline-flex items-center gap-1 ${colors.badge} text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg`}>
              {offer.offerLabel}
            </span>
          </div>
        )}

        <SoftIcon name={planIconName(offer.icon, 'flame')} className={`w-12 h-12 mb-4 ${offer.offerLabel ? 'mt-2' : ''}`} />

        <h4 className={`text-xl font-bold ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>{offer.name}</h4>
        {offer.description && (
          <p className={`text-sm mt-1 ${isDarkTheme ? 'text-slate-400' : 'text-gray-600'}`}>{offer.description}</p>
        )}

        <div className="mt-4">
          {offer.originalPriceMultiplier && price > 0 ? (
            <div className="flex items-baseline gap-2">
              <span className={`text-sm line-through ${isDarkTheme ? 'text-slate-500' : 'text-gray-400'}`}>
                &euro;{Math.round(price * offer.originalPriceMultiplier)}
              </span>
              <span className={`text-3xl font-extrabold ${colors.priceText}`}>&euro;{price}</span>
            </div>
          ) : (
            <span className={`text-3xl font-extrabold ${colors.priceText}`}>&euro;{price}</span>
          )}
        </div>
        <p className={`text-xs mt-1 ${isDarkTheme ? 'text-slate-500' : 'text-gray-500'}`}>
          {duration} {t('pricing:listing.days', 'days')}
        </p>

        <ul className="mt-4 space-y-2 flex-grow">
          {offer.features.map((feature, i) => (
            <li key={i} className={`flex items-center gap-2 text-sm ${isDarkTheme ? 'text-slate-300' : 'text-gray-700'}`}>
              <span className={colors.featureCheck}>&#10003;</span> {feature}
            </li>
          ))}
        </ul>

        {timeLeft !== null && timeLeft > 0 && (
          <div className={`mt-4 flex items-center gap-1.5 text-xs font-semibold ${colors.countdownText}`}>
            {timeLeft === 1
              ? t('pricing:specialOffers.lastDay', 'Last day!')
              : t('pricing:specialOffers.daysLeft', '{{days}} days left', { days: timeLeft })}
          </div>
        )}

        <button className={`mt-5 w-full py-3 rounded-xl font-bold text-white ${colors.button} transition-all shadow-md hover:shadow-lg`}>
          {isSelected
            ? t('pricing:specialOffers.selected', 'Selected — Choose Listing')
            : t('pricing:specialOffers.selectOffer', 'Select Offer')}
        </button>
      </div>
    </Animated>
  );
};

export default SpecialOfferCard;
